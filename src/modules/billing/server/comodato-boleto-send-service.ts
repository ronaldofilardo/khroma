import { z } from 'zod';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { endOfDay, startOfDay } from '@/modules/billing/domain/billing-date-utils';
import { canActorSendComodatoBoleto, canSendComodatoBoleto } from '@/modules/billing/domain/comodato-manual-workflow-rules';
import { notifyComodatoBoletoSent } from './billing-comodato-notifications';
import type { Session } from '@/server/session';

const sendComodatoBoletoSchema = z.object({
  installmentId: z.string().uuid('ID de parcela de comodato inválido.'),
  dueDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Vencimento inválido: use AAAA-MM-DD.'),
  reference: z.string().trim().max(120, 'Referência do boleto: máximo 120 caracteres.').optional(),
});

export async function sendComodatoBoleto(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'billing:comodato:send-boleto');
  if (session.role !== 'SUPORTE') {
    throw new ForbiddenError('Apenas o SUPORTE pode enviar boletos de comodato.');
  }
  const parsed = sendComodatoBoletoSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para envio de boleto de comodato.', parsed.error.flatten().fieldErrors);
  }

  return executeTenantTransaction(session, 'billing:comodato:send-boleto', async (tx) => {
    const now = new Date();
    const dueDate = new Date(
      Date.UTC(
        Number(parsed.data.dueDate.slice(0, 4)),
        Number(parsed.data.dueDate.slice(5, 7)) - 1,
        Number(parsed.data.dueDate.slice(8, 10)),
      ),
    );
    if (startOfDay(dueDate).getTime() < startOfDay(now).getTime()) {
      throw new ValidationError('Vencimento não pode ser anterior a hoje.', {
        dueDate: ['Vencimento não pode ser anterior a hoje.'],
      });
    }

    const installment = await tx.comodatoInstallment.findUnique({
      where: { id: parsed.data.installmentId },
      select: {
        id: true,
        comodatoChargeId: true,
        organizationId: true,
        installmentNumber: true,
        status: true,
        dueDate: true,
        boletoSentAt: true,
        integratorReportedPaidAt: true,
        comodatoCharge: { select: { activationChargeId: true } },
      },
    });
    if (installment === null) throw new NotFoundError('Parcela de comodato não encontrada.');
    if (installment.installmentNumber === 1 && installment.comodatoCharge?.activationChargeId) {
      throw new ConflictError('A 1ª parcela deste comodato é enviada junto ao boleto de ativação da 1ª licença.');
    }

    if (!canActorSendComodatoBoleto({ actorScope: session.scope })) {
      throw new ForbiddenError('Apenas o SUPORTE pode enviar boletos de comodato.');
    }
    if (!canSendComodatoBoleto(installment)) {
      throw new ConflictError(
        installment.boletoSentAt !== null
          ? 'Boleto já enviado para esta parcela de comodato.'
          : 'Apenas parcelas em aberto aceitam envio manual de boleto.',
      );
    }

    const boletoReference = parsed.data.reference || null;
    const vencimento = endOfDay(dueDate);
    const updated = await tx.comodatoInstallment.update({
      where: { id: installment.id },
      data: { boletoSentAt: now, boletoReference, dueDate: vencimento },
    });

    await recordAudit(tx, session.userId, installment.organizationId, {
      action: 'SEND_COMODATO_BOLETO',
      entityType: 'ComodatoInstallment',
      entityId: installment.id,
      before: { status: installment.status, dueDate: installment.dueDate, boletoSentAt: null },
      after: { boletoSentAt: now, boletoReference, dueDate: vencimento },
    });
    await notifyComodatoBoletoSent(tx, { installmentId: installment.id, organizationId: installment.organizationId, actorId: session.userId });

    return { installmentId: updated.id, dueDate: vencimento, boletoReference };
  });
}
