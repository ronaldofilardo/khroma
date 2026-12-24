import type { TenantTransaction } from '@/server/tenant-transaction';

/**
 * Resolve o gestor efetivo de uma disputa preservando `null` quando a organização
 * existe e está em custódia do SUPORTE (evita cair no `managerId` antigo).
 */
export function resolveEffectiveManagerFromMap(
  managerByOrg: ReadonlyMap<string, string | null>,
  organizationId: string,
  fallbackManagerId: string | null,
): string | null {
  return managerByOrg.has(organizationId)
    ? (managerByOrg.get(organizationId) ?? null)
    : fallbackManagerId;
}

export async function loadEffectiveManagerId(
  tx: TenantTransaction,
  organizationId: string,
  fallbackManagerId: string | null,
): Promise<string | null> {
  const liveOrg = await tx.organization.findUnique({
    where: { id: organizationId },
    select: { managerId: true },
  });
  return liveOrg !== undefined && liveOrg !== null ? liveOrg.managerId : fallbackManagerId;
}
