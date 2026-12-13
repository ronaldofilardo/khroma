import type { TenantTransaction } from '@/server/tenant-transaction';
import { ConflictError } from '@/server/errors';
import {
  toNumber,
  type ProductSeed,
  type ReportSnapshot,
} from './distribution-apuration-types';
import { loadManagerNames } from './distribution-activation-seeds';

/**
 * Agrega as linhas de licença dos relatórios quitados por produto, excluindo
 * linhas com contestação ABERTA ou CANCELADA (S1-04) e carregando gestores em lote (S3-01).
 */
export async function collectSeeds(
  tx: TenantTransaction,
  reports: readonly ReportSnapshot[],
): Promise<{ seeds: Map<string, ProductSeed>; feeExcludedAmount: number }> {
  const seeds = new Map<string, ProductSeed>();
  const managerNames = await loadManagerNames(
    tx,
    reports.map((report) => report.managerId),
  );
  let feeExcludedAmount = 0;

  for (const report of reports) {
    const managerName = report.managerId ? (managerNames.get(report.managerId) ?? 'Gestor') : null;
    const excludedLineIds = new Set((report.disputes ?? []).map((dispute) => dispute.lineId));

    for (const line of report.lines) {
      if (line.type === 'FEE') {
        feeExcludedAmount = Math.round((feeExcludedAmount + toNumber(line.amount)) * 100) / 100;
        continue;
      }
      if (line.productId === null || (line.id && excludedLineIds.has(line.id))) continue;

      const seed =
        seeds.get(line.productId) ??
        { productId: line.productId, code: '', name: '', contributions: [], rules: [] };
      const amount = toNumber(line.amount);
      const accumulated = seed.contributions.find((entry) => entry.reportId === report.id);
      if (accumulated !== undefined) {
        accumulated.amount = Math.round((accumulated.amount + amount) * 100) / 100;
        accumulated.licenseCount += line.quantity;
      } else {
        seed.contributions.push({
          reportId: report.id,
          organizationId: report.organizationId,
          managerId: report.managerId,
          managerName,
          licenseCount: line.quantity,
          amount,
        });
      }
      seeds.set(line.productId, seed);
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
  return tx.closingReport.findMany({
    where: { period, status: 'QUITADO' },
    select: {
      id: true,
      organizationId: true,
      managerId: true,
      lines: true,
      disputes: { where: { status: { in: ['ABERTA', 'CANCELADA'] } }, select: { lineId: true } },
    },
  });
}
