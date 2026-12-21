import { z } from 'zod';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { endOfDay, startOfDay } from '@/modules/billing/domain/billing-date-utils';
import { canSendBoleto } from '@/modules/billing/domain/activation-workflow-rules';
import { countPriorPaidCharges } from '@/modules/billing/server/prior-paid-charges';
import { lockChargeForUpdate } from '@/modules/billing/server/charge-lock';
import { syncComodatoOnSendBoletoInTx } from '@/modules/billing/server/activation-comodato-sync';
import { notifyFirstLicenseBoletoSent } from './billing-activation-notifications';
import type { Session } from '@/server/session';

const dueDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Vencimento inválido: use AAAA-MM-DD.')
  .refine((value) => {
    const parts = value.split('-');
    const year = Number(parts[0]);
    const month = Number(parts[1]);
    const day = Number(parts[2]);
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCMonth() + 1 === month && date.getUTCDate() === day;
  }, 'Vencimento inválido: use AAAA-MM-DD.');

const sendBoletoInputSchema = z.object({
  chargeId: z.string().uuid('ID de cobrança inválido.'),
  dueDate: dueDateSchema,
  reference: z.string().trim().max(120, 'Referência do boleto: máximo 120 caracteres.').optional(),
});

/**
 * Etapa 2 do fluxo manual da 1ª licença: o SUPORTE envia o boleto e define
 * o vencimento (P4) — o toggle do integrador apenas solicita a cobrança.
 */
export async function sendActivationBoleto(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'billing:activation:send-boleto');
  if (session.scope !== 'SUPORTE') {
    throw new ForbiddenError('Acesso exclusivo do SUPORTE.');
  }

  const parsed = sendBoletoInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(
      'Dados inválidos para envio de boleto.',
      parsed.error.flatten().fieldErrors,
    );
  }

  return executeTenantTransaction(session, 'billing:activation:send-boleto', async (tx) => {
    const now = new Date();
    const dueDate = new Date(Date.UTC(Number(parsed.data.dueDate.slice(0, 4)), Number(parsed.data.dueDate.slice(5, 7)) - 1, Number(parsed.data.dueDate.slice(8, 10))));
    if (startOfDay(dueDate).getTime() < startOfDay(now).getTime()) {
      throw new ValidationError('Vencimento não pode ser anterior a hoje.', { dueDate: ['Vencimento não pode ser anterior a hoje.'] });
    }
    await lockChargeForUpdate(tx, parsed.data.chargeId);
    const charge = await tx.charge.findFirst({
      where: { id: parsed.data.chargeId, deletedAt: null },
      select: { id: true, status: true, dueDate: true, organizationId: true, consumerAccountId: true, boletoSentAt: true, integratorReportedPaidAt: true, confirmedBy: true, split: true, channel: true },
    });
    if (charge === null) throw new NotFoundError('Cobrança não encontrada.');
    if (charge.channel === 'INTEGRADOR_ASAAS') throw new ValidationError('Parcela do Asaas próprio do integrador não segue a 1ª licença.');

    const priorPaidChargesCount = await countPriorPaidCharges(
      tx,
      charge.consumerAccountId,
      charge.id,
    );
    if (!canSendBoleto({ ...charge, priorPaidChargesCount })) {
      throw new ConflictError(
        charge.boletoSentAt !== null
          ? 'Boleto já enviado para esta cobrança.'
          : 'Cobrança fora da etapa de solicitação da 1ª licença.',
      );
    }

    const boletoReference = parsed.data.reference ?? null;
    const vencimento = endOfDay(dueDate);
    const updated = await tx.charge.update({
      where: { id: charge.id, organizationId: charge.organizationId },
      data: { boletoSentAt: now, boletoReference, dueDate: vencimento },
    });
    await syncComodatoOnSendBoletoInTx(tx, { chargeId: charge.id, now, dueDate: vencimento, boletoReference });

    await recordAudit(tx, session.userId, charge.organizationId, {
      action: 'SEND_ACTIVATION_BOLETO', entityType: 'Charge', entityId: charge.id,
      before: { status: charge.status, dueDate: charge.dueDate, boletoSentAt: null },
      after: { boletoSentAt: now, boletoReference, dueDate: vencimento },
    });
    await notifyFirstLicenseBoletoSent(tx, { chargeId: charge.id, organizationId: charge.organizationId, actorId: session.userId });
    return { chargeId: updated.id, dueDate: vencimento, boletoReference };
  });
}
