import type { TenantTransaction } from '@/server/tenant-transaction';
import { ConflictError, ValidationError } from '@/server/errors';
import {
  toNumber,
  type ProductSeed,
  type ReportSnapshot,
} from './distribution-apuration-types';

async function managerNameOf(tx: TenantTransaction, managerId: string | null): Promise<string | null> {
  if (managerId === null) return null;
  const manager = await tx.organization.findUnique({
    where: { id: managerId },
    select: { name: true },
  });
  return manager?.name ?? 'Gestor';
}

/**
 * Agrega as linhas de licença dos relatórios quitados por produto. Cada
 * relatório vira uma contribuição por produto (a carteira vem do `managerId`);
 * as linhas FEE ficam fora da base e são só somadas para exibição (D-24).
 */
export async function collectSeeds(
  tx: TenantTransaction,
  reports: readonly ReportSnapshot[],
): Promise<{ seeds: Map<string, ProductSeed>; feeExcludedAmount: number }> {
  const seeds = new Map<string, ProductSeed>();
  let feeExcludedAmount = 0;

  for (const report of reports) {
    const managerName = await managerNameOf(tx, report.managerId);
    for (const line of report.lines) {
      if (line.type === 'FEE') {
        feeExcludedAmount = Math.round((feeExcludedAmount + toNumber(line.amount)) * 100) / 100;
        continue;
      }
      if (line.productId === null) continue;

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
  const reports = await tx.closingReport.findMany({
    where: { period, status: 'QUITADO' },
    select: { id: true, organizationId: true, managerId: true, lines: true },
  });
  if (reports.length > 0) return reports;
  const message = `Nenhum relatório de fechamento quitado no período ${period}. Quite o fechamento antes de apurar a distribuição.`;
  throw new ValidationError(message, { period: [message] });
}
