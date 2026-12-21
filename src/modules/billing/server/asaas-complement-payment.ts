import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { getReportPaymentOutcome } from '@/modules/billing/domain/billing-rules';
import { checkPaidAmountMismatch } from '@/modules/billing/server/asaas-amount-guard';
import { releaseIntegratorBlocksIfCurrent } from '@/modules/billing/server/integrator-block-release';
import { trySettleResolvedClosingReport } from './closing-resolution-settle';

/** Quita cobrança complementar de fechamento após confirmação no Asaas. */
export async function applyComplementChargePayment(
  tx: TenantTransaction,
  asaasChargeId: string,
  paidValue?: number,
): Promise<'PROCESSED' | 'IGNORED' | 'NOT_FOUND' | 'AMOUNT_MISMATCH'> {
  if (typeof tx.closingComplementCharge?.findUnique !== 'function') return 'NOT_FOUND';
  const complement = await tx.closingComplementCharge.findUnique({ where: { asaasChargeId } });
  if (!complement) return 'NOT_FOUND';
  if (getReportPaymentOutcome(complement.status) === 'IGNORED') return 'IGNORED';

  const mismatch = await checkPaidAmountMismatch(tx, {
    organizationId: complement.organizationId,
    entityType: 'ClosingComplementCharge',
    entityId: complement.id,
    total: complement.amount,
    paidValue,
  });
  if (mismatch) return 'AMOUNT_MISMATCH';

  const now = new Date();
  await tx.closingComplementCharge.update({
    where: { id: complement.id },
    data: { status: 'QUITADO', paidAt: now },
  });
  await trySettleResolvedClosingReport(tx, {
    reportId: complement.reportId,
    now,
    actorId: null,
  });
  const released = await releaseIntegratorBlocksIfCurrent(
    tx,
    complement.organizationId,
    'Quitação da cobrança complementar via webhook Asaas.',
  );
  await recordAudit(tx, null, complement.organizationId, {
    action: 'QUIT_CLOSING_COMPLEMENT',
    entityType: 'ClosingComplementCharge',
    entityId: complement.id,
    before: { status: complement.status },
    after: { status: 'QUITADO', paidAt: now, releasedBlocks: released },
  });
  return 'PROCESSED';
}
