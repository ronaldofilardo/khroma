import { z } from 'zod';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { endOfDay, startOfDay } from '@/modules/billing/domain/billing-date-utils';
import { canActorSendComodatoBoleto, canSendComodatoBoleto } from '@/modules/billing/domain/comodato-manual-workflow-rules';
import { notifyComodatoBoletoSent } from './billing-comodato-notifications';
import type { Session } from '@/server/session';

const sendComodatoBoletoBatchSchema = z.object({
  installmentIds: z.array(z.string().uuid('ID de parcela de comodato inválido.')).min(1, 'Selecione ao menos uma parcela.').max(50, 'Máximo de 50 parcelas por lote.'),
  dueDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Vencimento inválido: use AAAA-MM-DD.'),
  reference: z.string().trim().max(120, 'Referência do boleto: máximo 120 caracteres.').optional(),
});

type LoadedBatchInstallment = {
  readonly id: string; readonly organizationId: string; readonly installmentNumber: number;
  readonly status: string; readonly boletoSentAt: Date | null; readonly integratorReportedPaidAt: Date | null;
  readonly comodatoCharge: { readonly activationChargeId: string | null; readonly consumerAccountId: string | null } | null;
};

function validateBatchInstallments(found: readonly LoadedBatchInstallment[], expectedCount: number): string {
  if (found.length !== expectedCount) throw new NotFoundError('Uma ou mais parcelas de comodato não foram encontradas.');
  const firstOrg = found[0]!.organizationId;
  const firstConsumer = found[0]!.comodatoCharge?.consumerAccountId ?? null;
  for (const inst of found) {
    const sameConsumer = (inst.comodatoCharge?.consumerAccountId ?? null) === firstConsumer;
    if (inst.organizationId !== firstOrg || !sameConsumer) {
      throw new ConflictError('Selecione parcelas do mesmo integrador e cliente.');
    }
    if (inst.installmentNumber === 1 && inst.comodatoCharge?.activationChargeId) {
      throw new ConflictError('A 1ª parcela unificada deve ser enviada junto ao boleto de ativação da 1ª licença.');
    }
    if (!canSendComodatoBoleto(inst)) {
      throw new ConflictError(inst.boletoSentAt !== null ? 'Uma das parcelas já possui boleto enviado.' : 'Apenas parcelas em aberto aceitam envio manual de boleto.');
    }
  }
  return firstOrg;
}

/** Envia um único boleto (mesmo vencimento/referência) para múltiplas parcelas do mesmo Integrador > Cliente. */
export async function sendComodatoBoletoBatch(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'billing:comodato:send-boleto');
  if (session.role !== 'SUPORTE' || !canActorSendComodatoBoleto({ actorScope: session.scope })) {
    throw new ForbiddenError('Apenas o SUPORTE pode enviar boletos de comodato.');
  }
  const parsed = sendComodatoBoletoBatchSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para envio em lote de boletos.', parsed.error.flatten().fieldErrors);
  }
  const uniqueIds = [...new Set(parsed.data.installmentIds)];

  return executeTenantTransaction(session, 'billing:comodato:send-boleto', async (tx) => {
    const now = new Date();
    const dueDate = new Date(Date.UTC(Number(parsed.data.dueDate.slice(0, 4)), Number(parsed.data.dueDate.slice(5, 7)) - 1, Number(parsed.data.dueDate.slice(8, 10))));
    if (startOfDay(dueDate).getTime() < startOfDay(now).getTime()) {
      throw new ValidationError('Vencimento não pode ser anterior a hoje.', { dueDate: ['Vencimento não pode ser anterior a hoje.'] });
    }
    const found = await tx.comodatoInstallment.findMany({
      where: { id: { in: uniqueIds } },
      select: {
        id: true, organizationId: true, installmentNumber: true, status: true,
        boletoSentAt: true, integratorReportedPaidAt: true,
        comodatoCharge: { select: { activationChargeId: true, consumerAccountId: true } },
      },
    });
    const organizationId = validateBatchInstallments(found, uniqueIds.length);
    const boletoReference = parsed.data.reference || null;
    const vencimento = endOfDay(dueDate);
    await tx.comodatoInstallment.updateMany({
      where: { id: { in: uniqueIds } },
      data: { boletoSentAt: now, boletoReference, dueDate: vencimento },
    });
    await recordAudit(tx, session.userId, organizationId, {
      action: 'SEND_COMODATO_BOLETO_BATCH', entityType: 'ComodatoInstallment', entityId: uniqueIds[0]!,
      after: { installmentIds: uniqueIds, count: uniqueIds.length, boletoReference, dueDate: vencimento },
    });
    await notifyComodatoBoletoSent(tx, {
      installmentId: uniqueIds[0]!, organizationId, actorId: session.userId, groupCount: uniqueIds.length,
    });
    return { count: uniqueIds.length, dueDate: vencimento, boletoReference };
  });
}
