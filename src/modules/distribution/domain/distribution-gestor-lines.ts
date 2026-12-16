import type { BaseContribution, DistributionLineDraft } from './distribution-types';
import { round2 } from './participation-rules';

type ManagerBucket = {
  amount: number;
  licenseCount: number;
  name: string;
  commissionPercent: number;
};

/**
 * Linhas dos Gestores: aplica `Organization.commissionPercent` (%) sobre a
 * parcela vigente faturada na sua carteira. Custódia fica com o SUPORTE.
 */
export function buildGestorLines(
  contributions: readonly BaseContribution[],
): DistributionLineDraft[] {
  const byManager = new Map<string, ManagerBucket>();
  for (const contribution of contributions) {
    if (contribution.managerId === null) continue;
    const rate = contribution.managerCommissionPercent ?? 0;
    const bucket = byManager.get(contribution.managerId) ?? {
      amount: 0,
      licenseCount: 0,
      name: contribution.managerName ?? 'Gestor',
      commissionPercent: rate,
    };
    bucket.amount = round2(bucket.amount + contribution.amount);
    bucket.licenseCount += contribution.licenseCount;
    byManager.set(contribution.managerId, bucket);
  }

  const ordered = [...byManager.entries()].sort((left, right) =>
    left[1].name.localeCompare(right[1].name),
  );
  const lines: DistributionLineDraft[] = [];
  for (const [managerId, bucket] of ordered) {
    if (bucket.commissionPercent <= 0) continue;
    const amount = round2((bucket.amount * bucket.commissionPercent) / 100);
    if (amount <= 0) continue;
    lines.push({
      actor: 'GESTOR',
      role: 'GESTOR',
      actorOrgId: managerId,
      actorCompanyId: null,
      sharePercent: bucket.commissionPercent,
      baseAmount: bucket.amount,
      amount,
      description: `Gestor — ${bucket.name} (${bucket.commissionPercent.toFixed(2)}% de R$ ${bucket.amount.toFixed(2)} em ${bucket.licenseCount} licença(s))`,
    });
  }
  return lines;
}
