import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { canReportPayment } from '@/modules/billing/domain/activation-workflow-rules';
import { isActivationCharge, isOpenCharge } from '@/modules/billing/domain/activation-charge-rules';
import { countPriorPaidCharges } from '@/modules/billing/server/prior-paid-charges';
import { chargeIdInputSchema } from '@/modules/billing/types';
import { assertIntegratorScope } from '@/modules/billing/server/integrator-scope';
import { lockChargeForUpdate } from '@/modules/billing/server/charge-lock';
import { syncComodatoOnReportPaymentInTx } from '@/modules/billing/server/activation-comodato-sync';
import { notifyFirstLicensePaymentReported } from './billing-activation-notifications';
import type { Session } from '@/server/session';

/**
 * Etapa 3 do fluxo manual da 1ª licença: o integrador relata o recebimento
 * do boleto. A cobrança continua EMITIDA — quitação e liberação da licença
 * são a Etapa 4, exclusiva do SUPORTE.
 */
export async function reportActivationPayment(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'billing:manage');
  assertIntegratorScope(session);

  const parsed = chargeIdInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para informar pagamento.', {
      chargeId: ['ID de cobrança inválido.'],
    });
  }

  return executeTenantTransaction(session, 'billing:manage', async (tx) => {
    await lockChargeForUpdate(tx, parsed.data.chargeId);
    const charge = await tx.charge.findFirst({
      where: { id: parsed.data.chargeId, organizationId: session.organizationId, deletedAt: null },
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
    if (charge === null) throw new NotFoundError('Cobrança não encontrada.');
    if (charge.channel === 'INTEGRADOR_ASAAS') {
      throw new ValidationError('Parcela do Asaas próprio do integrador não segue a 1ª licença.');
    }

    const priorPaidChargesCount = await countPriorPaidCharges(
      tx,
      charge.consumerAccountId,
      charge.id,
    );
    if (!canReportPayment({ ...charge, priorPaidChargesCount })) {
      throw new ConflictError(getReportBlockReason(charge, priorPaidChargesCount));
    }

    const now = new Date();
    const updated = await tx.charge.update({
      where: { id: charge.id, organizationId: charge.organizationId },
      data: { integratorReportedPaidAt: now },
    });
    await syncComodatoOnReportPaymentInTx(tx, { chargeId: charge.id, now });

    await recordAudit(tx, session.userId, charge.organizationId, {
      action: 'REPORT_ACTIVATION_PAYMENT',
      entityType: 'Charge',
      entityId: charge.id,
      before: { status: charge.status, integratorReportedPaidAt: null },
      after: { integratorReportedPaidAt: now, status: updated.status },
    });
    await notifyFirstLicensePaymentReported(tx, { chargeId: charge.id, organizationId: charge.organizationId, actorId: session.userId });

    return { chargeId: charge.id, reportedAt: now };
  });
}

/** Motivo amigável do bloqueio, na ordem das etapas do fluxo. */
function getReportBlockReason(
  charge: {
    readonly status: string;
    readonly boletoSentAt: Date | null;
    readonly integratorReportedPaidAt: Date | null;
    readonly split?: string;
  },
  priorPaidChargesCount: number,
): string {
  if (!isActivationCharge({ priorPaidChargesCount, split: charge.split })) {
    return 'Esta cobrança não é a 1ª licença da conta.';
  }
  if (!isOpenCharge(charge.status)) return 'Cobrança não está em aberto.';
  if (charge.boletoSentAt === null) return 'Aguardando o envio do boleto pelo SUPORTE.';
  return 'Pagamento já informado: aguarde a confirmação do SUPORTE.';
}
