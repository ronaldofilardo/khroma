import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError, NotFoundError, ConflictError, ValidationError } from '@/server/errors';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { releaseAccountBlockWhenFullyPaid } from '@/modules/billing/server/activation-unlock';
import { activateServicesForCharge } from '@/modules/billing/server/service-activation-service';
import { countPriorPaidCharges } from '@/modules/billing/server/prior-paid-charges';
import { canConfirmPayment } from '@/modules/billing/domain/activation-workflow-rules';
import { confirmActivationInputSchema } from '@/modules/billing/types';
import { getConfirmBlockReason } from '@/modules/billing/server/activation-confirmation-block';
import { recordActivationFeeIfAsaas } from '@/modules/billing/server/activation-fee-ledger';
import { lockChargeForUpdate } from '@/modules/billing/server/charge-lock';
import { confirmComodatoInstallmentsForChargeInTx } from '@/modules/billing/server/activation-comodato-sync';
import type { Session } from '@/server/session';

/** Etapa 4 do fluxo manual: quita a 1ª licença e libera a ativação. */
export async function confirmActivationPayment(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'billing:activation:confirm');
  if (session.scope !== 'SUPORTE') {
    throw new ForbiddenError('Acesso exclusivo do SUPORTE.');
  }

  const parsed = confirmActivationInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(
      'Dados inválidos para confirmação de ativação.',
      parsed.error.flatten().fieldErrors,
    );
  }

  return executeTenantTransaction(session, 'billing:activation:confirm', async (tx) => {
    await lockChargeForUpdate(tx, parsed.data.chargeId);
    const charge = await tx.charge.findFirst({
      where: { id: parsed.data.chargeId, deletedAt: null },
      select: {
        id: true,
        status: true,
        organizationId: true,
        consumerAccountId: true,
        boletoSentAt: true,
        integratorReportedPaidAt: true,
        confirmedBy: true,
        channel: true,
        split: true,
      },
    });
    if (charge === null) {
      throw new NotFoundError('Cobrança não encontrada.');
    }

    const priorPaidChargesCount = await countPriorPaidCharges(
      tx,
      charge.consumerAccountId,
      charge.id,
    );
    if (!canConfirmPayment({ ...charge, priorPaidChargesCount })) {
      throw new ConflictError(getConfirmBlockReason(charge, priorPaidChargesCount));
    }

    const now = new Date();
    const alreadyPaid = charge.status === 'PAGA';
    await tx.charge.update({
      where: { id: charge.id, organizationId: charge.organizationId },
      data: alreadyPaid
        ? { confirmedBy: 'SUPORTE_MANUAL', confirmationReason: parsed.data.reason }
        : {
            status: 'PAGA',
            paidAt: now,
            confirmedBy: 'SUPORTE_MANUAL',
            confirmationReason: parsed.data.reason,
          },
    });

    await recordActivationFeeIfAsaas(tx, charge);

    const activation = await activateServicesForCharge(tx, charge, 'SUPORTE_MANUAL', parsed.data.reason, session.userId);
    await confirmComodatoInstallmentsForChargeInTx(tx, { chargeId: charge.id, now, reason: parsed.data.reason, actorUserId: session.userId });

    const released = await releaseAccountBlockWhenFullyPaid(tx, {
      organizationId: charge.organizationId,
      consumerAccountId: charge.consumerAccountId,
      excludeChargeId: charge.id,
      reason: `Confirmação manual de ativação pelo SUPORTE: ${parsed.data.reason}`,
    });

    await recordAudit(tx, session.userId, charge.organizationId, {
      action: 'CONFIRM_ACTIVATION_PAYMENT_MANUAL',
      entityType: 'Charge',
      entityId: charge.id,
      before: { status: charge.status },
      after: {
        status: 'PAGA',
        confirmedBy: 'SUPORTE_MANUAL',
        reason: parsed.data.reason,
        releasedBlocks: released,
        itemsActivated: activation.activatedIds,
      },
    });

    return {
      chargeId: charge.id,
      activatedCount: activation.activatedCount,
      releasedBlocks: released,
    };
  });
}
