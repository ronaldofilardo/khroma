import type { ParticipationRule } from '@/modules/distribution/domain/distribution-rules';
import { toNumber, type CompanyLinkRow, type ParticipationRow } from './distribution-apuration-types';

/** Vínculo produto x Fornecedor vigente no último instante do período. */
export function resolveCurrentLink(
  links: readonly CompanyLinkRow[],
  productId: string,
  at: Date,
) {
  return links
    .filter((link) => link.productId === productId)
    .filter((link) => link.validFrom <= at && (link.validTo === null || link.validTo > at))
    .sort((left, right) => right.validFrom.getTime() - left.validFrom.getTime())[0];
}

export function buildRules(
  usable: readonly ParticipationRow[],
  currentLink: CompanyLinkRow | undefined,
  companyNames: ReadonlyMap<string, string>,
): ParticipationRule[] {
  return usable.map((rule): ParticipationRule => {
    const isSupplier = rule.actor === 'FORNECEDOR';
    const amount =
      rule.shareAmount !== null && rule.shareAmount !== undefined ? toNumber(rule.shareAmount) : undefined;
    const resolvedCompanyId = isSupplier ? (rule.companyId ?? currentLink?.companyId ?? null) : null;
    const resolvedLabel = isSupplier
      ? (rule.company?.name ?? companyNames.get(resolvedCompanyId ?? '') ?? rule.role)
      : undefined;
    return {
      actor: rule.actor,
      role: rule.role,
      sharePercent: toNumber(rule.sharePercent),
      ...(amount !== undefined ? { shareAmount: amount } : {}),
      companyId: resolvedCompanyId,
      label: resolvedLabel,
    };
  });
}
