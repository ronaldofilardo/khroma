import type {
  DistributionActor,
  DistributionComputation,
  ParticipationRule,
} from '@/modules/distribution/domain/distribution-rules';

export type RunStatus = 'PREVISTO' | 'PAGO' | 'CONCILIADO';

export function toNumber(value: { toString(): string }): number {
  return Number(String(value));
}

/** Janela [início, fim) do período AAAA-MM. */
export function periodBounds(period: string): { start: Date; end: Date } {
  const [yearPart, monthPart] = period.split('-');
  const year = Number(yearPart);
  const month = Number(monthPart);
  return { start: new Date(Date.UTC(year, month - 1, 1)), end: new Date(Date.UTC(year, month, 1)) };
}

/** Contribuição acumulada por relatório (mutável durante a leitura). */
export type MutableContribution = {
  reportId: string;
  organizationId: string;
  managerId: string | null;
  managerName: string | null;
  managerCommissionPercent: number;
  licenseCount: number;
  effectiveLicenseUnits: number;
  amount: number;
};

export type ProductSeed = {
  productId: string;
  code: string;
  name: string;
  contributions: MutableContribution[];
  rules: ParticipationRule[];
};

/** Linhas de um relatório de fechamento, no formato que a apuração lê. */
export type ReportSnapshot = {
  readonly id: string;
  readonly organizationId: string;
  readonly managerId: string | null;
  readonly disputes?: readonly { readonly lineId: string }[];
  readonly lines: readonly {
    readonly id?: string;
    readonly type: 'LICENSE' | 'FEE';
    readonly productId: string | null;
    readonly consumerAccountId?: string | null;
    readonly licenseCycle?: number | null;
    readonly quantity: number;
    readonly amount: { toString(): string };
  }[];
};

export type ParticipationRow = {
  readonly productId: string;
  readonly actor: DistributionActor;
  readonly role: string;
  readonly sharePercent: { toString(): string };
  readonly shareAmount?: { toString(): string } | null;
  readonly status: 'RASCUNHO' | 'APROVADA';
  readonly validFrom: Date;
  readonly validTo: Date | null;
};

export type CompanyLinkRow = {
  readonly productId: string;
  readonly companyId: string;
  readonly validFrom: Date;
  readonly validTo: Date | null;
  readonly company: { readonly name: string };
};

export type ProductRow = { readonly id: string; readonly code: string; readonly name: string };

export type Draft = { readonly seed: ProductSeed; readonly computed: DistributionComputation };

/** Vínculo produto x SPE vigente no último instante do período. */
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
    const isSpe = rule.actor === 'SPE';
    const amount =
      rule.shareAmount !== null && rule.shareAmount !== undefined ? toNumber(rule.shareAmount) : undefined;
    return {
      actor: rule.actor,
      role: rule.role,
      sharePercent: toNumber(rule.sharePercent),
      ...(amount !== undefined ? { shareAmount: amount } : {}),
      companyId: isSpe ? currentLink?.companyId ?? null : null,
      label: isSpe ? (companyNames.get(currentLink?.companyId ?? '') ?? rule.role) : undefined,
    };
  });
}
