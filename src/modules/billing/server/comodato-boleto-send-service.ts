import { z } from 'zod';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { endOfDay, startOfDay } from '@/modules/billing/domain/billing-date-utils';
import {
  canActorSendComodatoBoleto,
  canSendComodatoBoleto,
} from '@/modules/billing/domain/comodato-manual-workflow-rules';
import { reserveComodatoSerialsInTx } from './comodato-serial-reservation-service';
import type { Session } from '@/server/session';

const sendComodatoBoletoSchema = z.object({
  installmentId: z.string().uuid('ID de parcela de comodato inválido.'),
  dueDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Vencimento inválido: use AAAA-MM-DD.'),
  reference: z.string().trim().max(120, 'Referência do boleto: máximo 120 caracteres.').optional(),
  serialNumbers: z.array(z.string().trim().min(1)).optional(),
});

export async function sendComodatoBoleto(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'billing:comodato:send-boleto');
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
        managerId: true,
        installmentNumber: true,
        status: true,
        dueDate: true,
        boletoSentAt: true,
        integratorReportedPaidAt: true,
        comodatoCharge: { select: { productId: true, quantity: true } },
      },
    });
    if (installment === null) throw new NotFoundError('Parcela de comodato não encontrada.');

    const allowedActor = canActorSendComodatoBoleto({
      actorScope: session.scope,
      actorOrgId: session.organizationId,
      managerId: installment.managerId,
    });
    if (!allowedActor) {
      throw new ForbiddenError('Você não tem permissão para enviar boleto deste equipamento.');
    }
    if (!canSendComodatoBoleto(installment)) {
      throw new ConflictError(
        installment.boletoSentAt !== null
          ? 'Boleto já enviado para esta parcela de comodato.'
          : 'Apenas parcelas em aberto aceitam envio manual de boleto.',
      );
    }

    const reservedSerials =
      installment.installmentNumber === 1 && parsed.data.serialNumbers && parsed.data.serialNumbers.length > 0
        ? await reserveComodatoSerialsInTx(tx, {
            comodatoChargeId: installment.comodatoChargeId,
            productId: installment.comodatoCharge.productId,
            quantity: installment.comodatoCharge.quantity,
            serialNumbers: parsed.data.serialNumbers,
            actorScope: session.scope,
            actorOrgId: session.organizationId,
          })
        : [];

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
      after: { boletoSentAt: now, boletoReference, dueDate: vencimento, reservedSerials },
    });

    return { installmentId: updated.id, dueDate: vencimento, boletoReference, reservedSerials };
  });
}
