import type { DistributionLineDraft, ParticipationRule } from './distribution-types';
import { round2 } from './participation-rules';

/**
 * Linhas de atores fixos do lote: SPE (percentual próprio) e SUPORTE
 * (o que sobra depois de SPE e Gestores, absorvendo resíduo de arredondamento
 * e a base em custódia — assim a soma das linhas é exatamente a base).
 */
export function buildSpectLines(
  speRule: ParticipationRule | undefined,
  baseAmount: number,
): DistributionLineDraft[] {
  if (speRule === undefined) return [];

  const amount = round2((baseAmount * speRule.sharePercent) / 100);
  return [
    {
      actor: 'SPE',
      role: speRule.role,
      actorOrgId: null,
      actorCompanyId: speRule.companyId ?? null,
      sharePercent: speRule.sharePercent,
      baseAmount,
      amount,
      description: `SPE — ${speRule.label ?? speRule.role} (${speRule.sharePercent.toFixed(2)}% da base do produto)`,
    },
  ];
}

export function buildSupportLine(
  supportRule: ParticipationRule,
  baseAmount: number,
  supportAmount: number,
): DistributionLineDraft {
  return {
    actor: 'SUPORTE',
    role: supportRule.role,
    actorOrgId: null,
    actorCompanyId: null,
    sharePercent: supportRule.sharePercent,
    baseAmount,
    amount: supportAmount,
    description: `SUPORTE (${supportRule.sharePercent.toFixed(2)}% da base do produto)`,
  };
}
