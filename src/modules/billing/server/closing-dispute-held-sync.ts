import type { TenantTransaction } from '@/server/tenant-transaction';
import { sumAmounts } from '@/modules/billing/domain/billing-rules';
import { toNumber } from '@/modules/billing/server/amount';
import { trySettleResolvedClosingReport } from './closing-resolution-settle';

const POST_EMISSION_STATUSES = new Set([
  'AGUARDANDO_PAGAMENTO',
  'AGUARDANDO_RESOLUCAO',
  'VENCIDO',
  'QUITADO',
]);

/**
 * Recalcula `heldAmount` do relatório pós-emissão quando uma contestação é resolvida (G5).
 * Mantém retidas as linhas ABERTA, CANCELADA ou CONFIRMADA ainda não cobradas.
 */
export async function syncPostEmissionHeldAmount(
  tx: TenantTransaction,
  reportId: string,
  reportStatus: string | undefined,
): Promise<void> {
  if (!reportStatus || !POST_EMISSION_STATUSES.has(reportStatus)) return;
  const heldDisputes = await tx.closingReportDispute.findMany({
    where: {
      reportId,
      OR: [
        { status: { in: ['ABERTA', 'CANCELADA'] } },
        { status: 'CONFIRMADA', chargedAt: null },
      ],
    },
    select: { line: { select: { amount: true } } },
  });
  if (!Array.isArray(heldDisputes)) return;

  const heldAmount = sumAmounts(heldDisputes.map((entry) => toNumber(entry.line.amount)));
  await tx.closingReport.update({
    where: { id: reportId },
    data: { heldAmount },
  });
  if (reportStatus === 'AGUARDANDO_RESOLUCAO') {
    await trySettleResolvedClosingReport(tx, {
      reportId,
      reportStatus,
      now: new Date(),
      actorId: null,
    });
  }
}
