import type { ActivationStatus } from '@prisma/client';
import type { TenantTransaction } from '@/server/tenant-transaction';

/**
 * Sincroniza `activationStatus` nos seriais informados e, quando possível,
 * propaga o mesmo status aos componentes acoplados (`bundleComponents`)
 * dentro da mesma organização (isolamento multi-tenant).
 */
export async function syncInventoriesActivationStatus(
  tx: TenantTransaction,
  organizationId: string,
  serialNumbers: readonly string[],
  activationStatus: ActivationStatus,
): Promise<void> {
  const serials = [...new Set(serialNumbers.map((sn) => sn.trim()).filter(Boolean))];
  if (serials.length === 0 || !tx.equipmentInventory) return;
  const serialFilter = serials.length === 1 ? serials[0] : { in: serials };

  await tx.equipmentInventory.updateMany({
    where: { serialNumber: serialFilter, assignedOrgId: organizationId },
    data: { activationStatus },
  });

  if (typeof tx.equipmentInventory.findMany !== 'function') return;
  const parents = await tx.equipmentInventory.findMany({
    where: { serialNumber: serialFilter, assignedOrgId: organizationId },
    select: { id: true },
  });
  const parentIds = (Array.isArray(parents) ? parents : []).map((row) => row.id);
  if (parentIds.length === 0) return;

  await tx.equipmentInventory.updateMany({
    where: { parentInventoryId: { in: parentIds }, assignedOrgId: organizationId },
    data: { activationStatus },
  });
}

export async function syncInventoryActivationStatus(
  tx: TenantTransaction,
  organizationId: string,
  serialNumber: string | null | undefined,
  activationStatus: ActivationStatus,
): Promise<void> {
  await syncInventoriesActivationStatus(
    tx,
    organizationId,
    serialNumber ? [serialNumber] : [],
    activationStatus,
  );
}
