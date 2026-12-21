import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { releaseIntegratorBlocksIfCurrent } from '@/modules/billing/server/integrator-block-release';

export interface TrySettleResolvedParams {
  readonly reportId: string | undefined;
  readonly reportStatus?: string;
  readonly now: Date;
  readonly actorId: string | null;
}

async function countPendingResolutionItems(tx: TenantTransaction, reportId: string): Promise<number> {
  const hasDisputeCount = typeof tx.closingReportDispute?.count === 'function';
  const hasComplementCount = typeof tx.closingComplementCharge?.count === 'function';
  const [openDisputes, unchargedConfirmed, openComplements] = await Promise.all([
    hasDisputeCount
      ? tx.closingReportDispute.count({ where: { reportId, status: 'ABERTA' } })
      : 0,
    hasDisputeCount
      ? tx.closingReportDispute.count({
          where: { reportId, status: 'CONFIRMADA', chargedAt: null },
        })
      : 0,
    hasComplementCount
      ? tx.closingComplementCharge.count({
          where: { reportId, status: { in: ['AGUARDANDO_PAGAMENTO', 'VENCIDO'] } },
        })
      : 0,
  ]);
  return (openDisputes ?? 0) + (unchargedConfirmed ?? 0) + (openComplements ?? 0);
}

/**
 * Tenta quitar um fechamento em `AGUARDANDO_RESOLUCAO` quando não restam
 * contestações ABERTA, CONFIRMADA sem cobrança ou complementares em aberto.
 */
export async function trySettleResolvedClosingReport(
  tx: TenantTransaction,
  params: TrySettleResolvedParams,
): Promise<boolean> {
  if (!params.reportId || typeof tx.closingReport?.findUnique !== 'function') return false;
  if (params.reportStatus !== undefined && params.reportStatus !== 'AGUARDANDO_RESOLUCAO') {
    return false;
  }

  const report = await tx.closingReport.findUnique({
    where: { id: params.reportId },
    select: { id: true, organizationId: true, status: true },
  });
  if (!report || report.status !== 'AGUARDANDO_RESOLUCAO') return false;

  const pendingCount = await countPendingResolutionItems(tx, report.id);
  if (pendingCount > 0) return false;

  await tx.closingReport.update({
    where: { id: report.id, status: 'AGUARDANDO_RESOLUCAO' },
    data: { status: 'QUITADO', paidAt: params.now, heldAmount: 0 },
  });
  const releasedBlocks = await releaseIntegratorBlocksIfCurrent(
    tx,
    report.organizationId,
    'Fechamento aguardando resolução quitado após conclusão das contestações.',
  );
  await recordAudit(tx, params.actorId, report.organizationId, {
    action: 'QUIT_RESOLVED_CLOSING_REPORT',
    entityType: 'ClosingReport',
    entityId: report.id,
    before: { status: 'AGUARDANDO_RESOLUCAO' },
    after: { status: 'QUITADO', paidAt: params.now, heldAmount: 0, releasedBlocks },
  });
  return true;
}
