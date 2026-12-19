import type { DistributionLineDraft, ParticipationRule } from './distribution-types';
import { round2 } from './participation-rules';

/**
 * Demais atores (fornecedores/empresas/Fornecedores) recebem o valor absoluto cadastrado
 * em R$ por licença efetiva (proporcionalizado em pro-rata); Khroma (SUPORTE) recebe o resíduo.
 */
export function buildFixedActorLines(
  supplierRules: readonly ParticipationRule[],
  baseAmount: number,
  effectiveLicenseUnits: number,
): DistributionLineDraft[] {
  const lines: DistributionLineDraft[] = [];
  for (const rule of supplierRules) {
    const fixedUnit = rule.shareAmount ?? 0;
    if (fixedUnit <= 0) continue;
    const amount = round2(fixedUnit * effectiveLicenseUnits);
    if (amount <= 0) continue;
    const effectivePercent = baseAmount > 0 ? round2((amount / baseAmount) * 100) : 0;
    lines.push({
      actor: 'FORNECEDOR',
      role: rule.role,
      actorOrgId: null,
      actorCompanyId: rule.companyId ?? null,
      sharePercent: effectivePercent,
      baseAmount,
      amount,
      description: `${rule.role} (R$ ${fixedUnit.toFixed(2)} × ${effectiveLicenseUnits.toFixed(2).replace('.00', '')} lic.)`,
    });
  }
  return lines;
}

export function buildSupportLine(
  supportRule: ParticipationRule | undefined,
  baseAmount: number,
  supportAmount: number,
): DistributionLineDraft {
  const effectivePercent = baseAmount > 0 ? round2((supportAmount / baseAmount) * 100) : 0;
  return {
    actor: 'SUPORTE',
    role: supportRule?.role ?? 'KHROMA',
    actorOrgId: null,
    actorCompanyId: null,
    sharePercent: effectivePercent,
    baseAmount,
    amount: supportAmount,
    description: `SUPORTE (${effectivePercent.toFixed(2)}% residual da base do produto)`,
  };
}
