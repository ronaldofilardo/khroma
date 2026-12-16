import type { ProductSeed } from './distribution-apuration-types';

export type ManagerProfile = {
  readonly name: string;
  readonly commissionPercent: number;
};

export function resolveManagerMeta(
  managerId: string | null,
  profiles: ReadonlyMap<string, ManagerProfile>,
): { readonly managerName: string | null; readonly managerCommissionPercent: number } {
  if (!managerId) {
    return { managerName: null, managerCommissionPercent: 0 };
  }
  const profile = profiles.get(managerId);
  return {
    managerName: profile?.name ?? 'Gestor',
    managerCommissionPercent: profile?.commissionPercent ?? 0,
  };
}

export type ContributionEntryInput = {
  readonly productId: string;
  readonly reportId: string;
  readonly organizationId: string;
  readonly managerId: string | null;
  readonly managerName: string | null;
  readonly managerCommissionPercent: number;
  readonly quantity: number;
  readonly effectiveUnits: number;
  readonly amount: number;
};

export function appendProductContribution(
  seeds: Map<string, ProductSeed>,
  entry: ContributionEntryInput,
): void {
  const seed =
    seeds.get(entry.productId) ??
    { productId: entry.productId, code: '', name: '', contributions: [], rules: [] };
  const accumulated = seed.contributions.find((contrib) => contrib.reportId === entry.reportId);
  if (accumulated !== undefined) {
    accumulated.amount = Math.round((accumulated.amount + entry.amount) * 100) / 100;
    accumulated.licenseCount += entry.quantity;
    accumulated.effectiveLicenseUnits =
      Math.round((accumulated.effectiveLicenseUnits + entry.effectiveUnits) * 10000) / 10000;
  } else {
    seed.contributions.push({
      reportId: entry.reportId,
      organizationId: entry.organizationId,
      managerId: entry.managerId,
      managerName: entry.managerName,
      managerCommissionPercent: entry.managerCommissionPercent,
      licenseCount: entry.quantity,
      effectiveLicenseUnits: entry.effectiveUnits,
      amount: entry.amount,
    });
  }
  seeds.set(entry.productId, seed);
}
