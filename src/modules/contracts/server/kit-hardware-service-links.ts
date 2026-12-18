import type { TenantTransaction } from '@/server/tenant-transaction';

export type HardwareServiceLinkContext = {
  readonly allowedServicesByHardwareId: ReadonlyMap<string, ReadonlySet<string>> | null;
  readonly requiredServiceIdsByHardwareId: ReadonlyMap<string, ReadonlySet<string>>;
};

export async function preloadHardwareServiceLinks(
  tx: TenantTransaction,
  hardwareIds: readonly string[],
): Promise<HardwareServiceLinkContext> {
  if (hardwareIds.length === 0 || typeof tx.productServiceLink?.findMany !== 'function') {
    return { allowedServicesByHardwareId: null, requiredServiceIdsByHardwareId: new Map() };
  }

  const links = await tx.productServiceLink.findMany({
    where: { hardwareId: { in: [...hardwareIds] } },
    select: { hardwareId: true, serviceId: true, kind: true },
  });
  if (!Array.isArray(links)) {
    return { allowedServicesByHardwareId: null, requiredServiceIdsByHardwareId: new Map() };
  }

  const allowedByHardware = new Map<string, Set<string>>();
  const requiredByHardware = new Map<string, Set<string>>();
  for (const hardwareId of hardwareIds) {
    allowedByHardware.set(hardwareId, new Set());
    requiredByHardware.set(hardwareId, new Set());
  }
  for (const link of links) {
    const targetHardwareId = link.hardwareId ?? (hardwareIds.length === 1 ? hardwareIds[0] : undefined);
    if (!targetHardwareId) continue;
    allowedByHardware.get(targetHardwareId)?.add(link.serviceId);
    if (link.kind === 'OBRIGATORIO') requiredByHardware.get(targetHardwareId)?.add(link.serviceId);
  }

  return {
    allowedServicesByHardwareId: allowedByHardware,
    requiredServiceIdsByHardwareId: requiredByHardware,
  };
}

export async function resolveAllowedHardwareServiceIds(
  tx: TenantTransaction,
  hardwareId: string | null,
  cached: ReadonlyMap<string, ReadonlySet<string>> | null | undefined,
  hasBatchContext: boolean,
): Promise<ReadonlySet<string> | null> {
  if (hardwareId === null) return null;
  if (cached?.has(hardwareId)) return cached.get(hardwareId) ?? null;
  if (hasBatchContext || typeof tx.productServiceLink?.findMany !== 'function') return null;
  const links = await tx.productServiceLink.findMany({ where: { hardwareId }, select: { serviceId: true } });
  return new Set(links.map((link) => link.serviceId));
}

export async function resolveRequiredHardwareServiceIds(
  tx: TenantTransaction,
  hardwareId: string | null,
  cached: ReadonlyMap<string, ReadonlySet<string>> | undefined,
  hasBatchContext: boolean,
): Promise<readonly string[]> {
  if (hardwareId === null) return [];
  if (cached?.has(hardwareId)) return [...(cached.get(hardwareId) ?? [])];
  if (hasBatchContext || typeof tx.productServiceLink?.findMany !== 'function') return [];
  const links = await tx.productServiceLink.findMany({
    where: { hardwareId, kind: 'OBRIGATORIO' },
    select: { serviceId: true },
  });
  return links.map((link) => link.serviceId);
}
