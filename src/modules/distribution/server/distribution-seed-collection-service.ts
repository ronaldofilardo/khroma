import type { TenantTransaction } from '@/server/tenant-transaction';
import { ConflictError } from '@/server/errors';
import { periodBounds, toNumber, type ProductSeed, type ReportSnapshot } from './distribution-apuration-types';
import { loadManagerProfiles } from './distribution-activation-seeds';
import { loadProrataContext, resolveEffectiveUnits } from './distribution-prorata-units';
import { appendProductContribution, resolveManagerMeta } from './distribution-seed-accumulator';

/**
 * Agrega as linhas de licença dos relatórios quitados por produto, excluindo
 * linhas com contestação ABERTA ou CANCELADA (S1-04) e carregando gestores em lote (S3-01).
 */
export async function collectSeeds(
  tx: TenantTransaction,
  reports: readonly ReportSnapshot[],
  at: Date = new Date(),
): Promise<{ seeds: Map<string, ProductSeed>; feeExcludedAmount: number }> {
  const seeds = new Map<string, ProductSeed>();
  const [managerProfiles, prorataContext] = await Promise.all([
    loadManagerProfiles(tx, reports.map((report) => report.managerId)),
    loadProrataContext(tx, reports),
  ]);
  let feeExcludedAmount = 0;

  for (const report of reports) {
    const { managerName, managerCommissionPercent } = resolveManagerMeta(report.managerId, managerProfiles);
    const excludedLineIds = new Set((report.disputes ?? []).map((dispute) => dispute.lineId));

    for (const line of report.lines) {
      if (line.type === 'FEE') {
        feeExcludedAmount = Math.round((feeExcludedAmount + toNumber(line.amount)) * 100) / 100;
        continue;
      }
      if (line.informational === true || line.productId === null || (line.id && excludedLineIds.has(line.id))) {
        continue;
      }
      const amount = toNumber(line.amount);
      appendProductContribution(seeds, {
        productId: line.productId,
        reportId: report.id,
        organizationId: report.organizationId,
        managerId: report.managerId,
        managerName,
        managerCommissionPercent,
        quantity: line.quantity,
        effectiveUnits: resolveEffectiveUnits(line, amount, prorataContext, at),
        amount,
      });
    }
  }
  return { seeds, feeExcludedAmount };
}

export async function assertNoRunForPeriod(tx: TenantTransaction, period: string): Promise<void> {
  const existing = await tx.distributionRun.findMany({
    where: { period },
    select: { productName: true },
  });
  if (existing.length === 0) return;
  const names = existing.map((run) => run.productName).join(', ');
  throw new ConflictError(`Já existe lote de distribuição para o período ${period} (${names}).`);
}

export async function loadQuitadoReports(
  tx: TenantTransaction,
  period: string,
): Promise<ReportSnapshot[]> {
  const { start, end } = periodBounds(period);
  return tx.closingReport.findMany({
    where: {
      status: 'QUITADO',
      OR: [
        { paidAt: { gte: start, lt: end } },
        { period, paidAt: null },
      ],
    },
    select: {
      id: true,
      organizationId: true,
      managerId: true,
      lines: true,
      disputes: {
        where: {
          OR: [
            { status: { in: ['ABERTA', 'CANCELADA'] } },
            { status: 'CONFIRMADA', chargedAt: null },
            { status: 'CONFIRMADA', complementChargeId: { not: null } },
          ],
        },
        select: { lineId: true, status: true },
      },
    },
  });
}
