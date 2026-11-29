import type {
  BaseContribution,
  DistributionLineDraft,
  ParticipationRule,
} from './distribution-types';
import { round2 } from './participation-rules';

/**
 * Linhas dos Gestores: uma por carteira regional (contribuições sem gestor
 * ficam com o SUPORTE — custódia, D-04), ordenadas por nome para saída estável.
 */
export function buildGestorLines(
  gestorRule: ParticipationRule | undefined,
  contributions: readonly BaseContribution[],
): DistributionLineDraft[] {
  if (gestorRule === undefined) return [];

  const byManager = new Map<string, { amount: number; licenseCount: number; name: string }>();
  for (const contribution of contributions) {
    if (contribution.managerId === null) continue; // custódia: fica com o SUPORTE (D-04)
    const bucket = byManager.get(contribution.managerId) ?? {
      amount: 0,
      licenseCount: 0,
      name: contribution.managerName ?? 'Gestor',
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
    const amount = round2((bucket.amount * gestorRule.sharePercent) / 100);
    lines.push({
      actor: 'GESTOR',
      role: gestorRule.role,
      actorOrgId: managerId,
      actorCompanyId: null,
      sharePercent: gestorRule.sharePercent,
      baseAmount: bucket.amount,
      amount,
      description: `Gestor — ${bucket.name} (${gestorRule.sharePercent.toFixed(2)}% da carteira: R$ ${bucket.amount.toFixed(2)} em ${bucket.licenseCount} licença(s))`,
    });
  }
  return lines;
}
