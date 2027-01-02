import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { releaseIntegratorBlocksIfCurrent } from '@/modules/billing/server/integrator-block-release';
import { applyConsumerChargePayment } from '@/modules/billing/server/asaas-payment-unlock';
import { applyComodatoInstallmentPayment } from '@/modules/billing/server/asaas-comodato-webhook';
import { applyComplementChargePayment } from '@/modules/billing/server/asaas-complement-payment';
import { emitClosingSettlementXeqmateSignals } from '@/modules/billing/server/closing-xeqmate-sync';
import { checkPaidAmountMismatch } from '@/modules/billing/server/asaas-amount-guard';
import { lockChargeForUpdate } from '@/modules/billing/server/charge-lock';
import {
  getChargePaymentOutcome,
  getReportPaymentOutcome,
} from '@/modules/billing/domain/billing-rules';

/**
 * Quitação via webhook Asaas: cobrança do consumidor, fechamento principal,
 * cobrança complementar do fechamento ou parcela de comodato.
 */
export async function applyPayment(
  tx: TenantTransaction,
  asaasChargeId: string,
  paidValue?: number,
): Promise<string> {
  const charge = await tx.charge.findUnique({
    where: { asaasChargeId },
    include: { items: { select: { type: true } } },
  });
  if (charge) {
    await lockChargeForUpdate(tx, charge.id);
    const lockedCharge =
      (await tx.charge.findUnique({
        where: { id: charge.id },
        include: { items: { select: { type: true } } },
      })) ?? charge;
    if (lockedCharge.channel === 'INTEGRADOR_ASAAS') return 'IGNORED';
    if (getChargePaymentOutcome(lockedCharge.status) === 'IGNORED') return 'IGNORED';
    const mismatch = await checkPaidAmountMismatch(tx, {
      organizationId: lockedCharge.organizationId,
      entityType: 'Charge',
      entityId: lockedCharge.id,
      total: lockedCharge.totalAmount,
      paidValue,
    });
    if (mismatch) return 'AMOUNT_MISMATCH';
    await applyConsumerChargePayment(tx, lockedCharge, new Date());
    return 'PROCESSED';
  }

  const report = await tx.closingReport.findUnique({ where: { asaasChargeId } });
  if (report) {
    if (getReportPaymentOutcome(report.status) === 'IGNORED') return 'IGNORED';
    const mismatch = await checkPaidAmountMismatch(tx, {
      organizationId: report.organizationId,
      entityType: 'ClosingReport',
      entityId: report.id,
      total: report.totalAmount,
      held: report.heldAmount,
      paidValue,
    });
    if (mismatch) return 'AMOUNT_MISMATCH';
    const now = new Date();
    await tx.closingReport.update({
      where: { id: report.id, organizationId: report.organizationId, status: report.status },
      data: { status: 'QUITADO', paidAt: now },
    });
    const released = await releaseIntegratorBlocksIfCurrent(
      tx,
      report.organizationId,
      'Quitação do relatório de fechamento via webhook Asaas.',
    );
    if (released === 0) {
      await emitClosingSettlementXeqmateSignals(tx, { reportId: report.id, organizationId: report.organizationId });
    }
    await recordAudit(tx, null, report.organizationId, {
      action: 'QUIT_CLOSING_REPORT',
      entityType: 'ClosingReport',
      entityId: report.id,
      before: { status: report.status },
      after: { status: 'QUITADO', paidAt: now, releasedBlocks: released },
    });
    return 'PROCESSED';
  }

  const complementStatus = await applyComplementChargePayment(tx, asaasChargeId, paidValue);
  if (complementStatus !== 'NOT_FOUND') return complementStatus;

  return applyComodatoInstallmentPayment(tx, asaasChargeId, paidValue);
}
