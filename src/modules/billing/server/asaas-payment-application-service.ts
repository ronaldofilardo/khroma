import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { releaseBlocks } from '@/modules/billing/server/access-block-service';
import { applyConsumerChargePayment } from '@/modules/billing/server/asaas-payment-unlock';
import { applyComodatoInstallmentPayment } from '@/modules/billing/server/asaas-comodato-webhook';
import {
  getChargePaymentOutcome,
  getReportPaymentOutcome,
} from '@/modules/billing/domain/billing-rules';

async function applyComplementChargePayment(
  tx: TenantTransaction,
  asaasChargeId: string,
): Promise<'PROCESSED' | 'IGNORED' | 'NOT_FOUND'> {
  if (typeof tx.closingComplementCharge?.findUnique !== 'function') return 'NOT_FOUND';
  const complement = await tx.closingComplementCharge.findUnique({ where: { asaasChargeId } });
  if (!complement) return 'NOT_FOUND';
  if (getReportPaymentOutcome(complement.status) === 'IGNORED') return 'IGNORED';

  const now = new Date();
  await tx.closingComplementCharge.update({
    where: { id: complement.id },
    data: { status: 'QUITADO', paidAt: now },
  });
  await recordAudit(tx, null, complement.organizationId, {
    action: 'QUIT_CLOSING_COMPLEMENT',
    entityType: 'ClosingComplementCharge',
    entityId: complement.id,
    before: { status: complement.status },
    after: { status: 'QUITADO', paidAt: now },
  });
  return 'PROCESSED';
}

/**
 * Quitação via webhook Asaas: cobrança do consumidor, fechamento principal,
 * cobrança complementar do fechamento ou parcela de comodato.
 */
export async function applyPayment(tx: TenantTransaction, asaasChargeId: string): Promise<string> {
  const charge = await tx.charge.findUnique({
    where: { asaasChargeId },
    include: { items: { select: { type: true } } },
  });
  if (charge) {
    if (getChargePaymentOutcome(charge.status) === 'IGNORED') return 'IGNORED';
    await applyConsumerChargePayment(tx, charge, new Date());
    return 'PROCESSED';
  }

  const report = await tx.closingReport.findUnique({ where: { asaasChargeId } });
  if (report) {
    if (getReportPaymentOutcome(report.status) === 'IGNORED') return 'IGNORED';
    const now = new Date();
    await tx.closingReport.update({
      where: { id: report.id, organizationId: report.organizationId },
      data: { status: 'QUITADO', paidAt: now },
    });
    const released = await releaseBlocks(tx, report.organizationId, {
      scope: 'INTEGRADOR',
      consumerAccountId: null,
      reason: 'Quitação do relatório de fechamento via webhook Asaas.',
    });
    await recordAudit(tx, null, report.organizationId, {
      action: 'QUIT_CLOSING_REPORT',
      entityType: 'ClosingReport',
      entityId: report.id,
      before: { status: report.status },
      after: { status: 'QUITADO', paidAt: now, releasedBlocks: released },
    });
    return 'PROCESSED';
  }

  const complementStatus = await applyComplementChargePayment(tx, asaasChargeId);
  if (complementStatus !== 'NOT_FOUND') return complementStatus;

  return applyComodatoInstallmentPayment(tx, asaasChargeId);
}
