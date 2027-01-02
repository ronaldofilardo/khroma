import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { OPERATIONAL_FEE_AMOUNT } from '@/modules/billing/domain/billing-rules';
import { revokeServicesForRefundedCharge } from '@/modules/billing/server/service-revocation-service';
import { applyComodatoInstallmentRefund } from '@/modules/billing/server/asaas-comodato-webhook';
import { applyComplementChargeRefund } from '@/modules/billing/server/asaas-complement-refund';
import { refundComodatoForActivationChargeInTx } from '@/modules/billing/server/activation-comodato-sync';
import { lockChargeForUpdate } from './charge-lock';

/**
 * Estorno via webhook Asaas: devolve a taxa apurada (ledger append-only) e
 * reverte cobrança ou relatório quitado para o estado anterior.
 */
export async function applyPaymentDeletion(
  tx: TenantTransaction,
  asaasChargeId: string,
): Promise<string> {
  const chargeRef = await tx.charge.findUnique({
    where: { asaasChargeId },
    select: { id: true, organizationId: true, channel: true, status: true },
  });
  if (chargeRef !== null) {
    if (chargeRef.channel === 'INTEGRADOR_ASAAS') return 'IGNORED';
    if (chargeRef.status !== 'PAGA') return 'IGNORED';
    await lockChargeForUpdate(tx, chargeRef.id);
    const charge = await tx.charge.findUnique({
      where: { asaasChargeId },
      include: { items: { select: { type: true } }, feeEntries: { select: { kind: true } } },
    });
    if (charge === null || charge.channel === 'INTEGRADOR_ASAAS' || charge.status !== 'PAGA') return 'IGNORED';

    const updated = await tx.charge.update({
      where: { id: charge.id, organizationId: charge.organizationId, status: 'PAGA' },
      data: { status: 'ESTORNADA', paidAt: null },
    });

    const hasFee = charge.items.some((line) => line.type === 'FEE');
    const alreadyApurada = charge.feeEntries.some((entry) => entry.kind === 'APURADA');
    const alreadyEstorno = charge.feeEntries.some((entry) => entry.kind === 'ESTORNO');
    let feeReversed = false;
    if (hasFee && alreadyApurada && !alreadyEstorno) {
      const inserted = await tx.operationalFeeEntry.createMany({
        data: [
          {
            organizationId: charge.organizationId,
            chargeId: charge.id,
            kind: 'ESTORNO',
            amount: -OPERATIONAL_FEE_AMOUNT,
            reason: 'Estorno do pagamento: taxa apurada devolvida (ledger append-only).',
          },
        ],
        skipDuplicates: true,
      });
      feeReversed = inserted.count === 1;
    }

    const revocation = await revokeServicesForRefundedCharge(tx, charge);
    await refundComodatoForActivationChargeInTx(tx, charge.id);

    await recordAudit(tx, null, charge.organizationId, {
      action: 'REFUND_CHARGE',
      entityType: 'Charge',
      entityId: charge.id,
      before: { status: 'PAGA' },
      after: { status: updated.status, feeReversed, revokedItems: revocation.revokedCount },
    });
    return 'PROCESSED';
  }

  const report = await tx.closingReport.findUnique({ where: { asaasChargeId } });
  if (report !== null) {
    if (report.status !== 'QUITADO') return 'IGNORED';
    await tx.closingReport.update({
      where: { id: report.id, organizationId: report.organizationId, status: 'QUITADO' },
      data: { status: 'AGUARDANDO_PAGAMENTO', paidAt: null },
    });
    await recordAudit(tx, null, report.organizationId, {
      action: 'REFUND_CLOSING_REPORT',
      entityType: 'ClosingReport',
      entityId: report.id,
      before: { status: 'QUITADO' },
      after: { status: 'AGUARDANDO_PAGAMENTO', requiresBlockReview: true },
    });
    return 'PROCESSED';
  }

  const complementStatus = await applyComplementChargeRefund(tx, asaasChargeId);
  if (complementStatus !== 'NOT_FOUND') return complementStatus;

  return applyComodatoInstallmentRefund(tx, asaasChargeId);
}
