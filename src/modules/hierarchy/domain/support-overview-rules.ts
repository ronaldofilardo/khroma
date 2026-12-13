import { extractPhoneDdd, resolveDddRegionLabel } from './ddd-region-rules';

interface RegionOrgSeed {
  readonly id: string;
  readonly phone: string | null;
}

export interface SupportRegionRow {
  readonly ddd: string;
  readonly regionLabel: string;
  readonly integratorsCount: number;
  readonly consumersCount: number;
  readonly licensesOn: number;
  readonly licensesOff: number;
  readonly totalBilled: number;
}

interface OrgStatsMaps {
  readonly consumersByOrg: ReadonlyMap<string, number>;
  readonly licensesOnByOrg: ReadonlyMap<string, number>;
  readonly licensesOffByOrg: ReadonlyMap<string, number>;
  readonly billedByOrg: ReadonlyMap<string, number>;
}

/** Agrega produção por região (unicamente via DDD do telefone do integrador). */
export function aggregateSupportRegions(
  organizations: readonly RegionOrgSeed[],
  stats: OrgStatsMaps,
): SupportRegionRow[] {
  const grouped = new Map<string, SupportRegionRow>();

  for (const org of organizations) {
    const ddd = extractPhoneDdd(org.phone) ?? 'SEM_DDD';
    const current = grouped.get(ddd) ?? {
      ddd,
      regionLabel: resolveDddRegionLabel(ddd === 'SEM_DDD' ? null : ddd),
      integratorsCount: 0,
      consumersCount: 0,
      licensesOn: 0,
      licensesOff: 0,
      totalBilled: 0,
    };
    grouped.set(ddd, {
      ...current,
      integratorsCount: current.integratorsCount + 1,
      consumersCount: current.consumersCount + (stats.consumersByOrg.get(org.id) ?? 0),
      licensesOn: current.licensesOn + (stats.licensesOnByOrg.get(org.id) ?? 0),
      licensesOff: current.licensesOff + (stats.licensesOffByOrg.get(org.id) ?? 0),
      totalBilled: current.totalBilled + (stats.billedByOrg.get(org.id) ?? 0),
    });
  }

  return Array.from(grouped.values()).sort((first, second) => second.totalBilled - first.totalBilled);
}
