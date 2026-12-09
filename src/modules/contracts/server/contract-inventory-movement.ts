import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordEquipmentMovements } from '@/modules/equipment/server/equipment-movement-ledger';
import type { EquipmentStatus } from '@/modules/equipment/domain/equipment-status';

export async function recordContractInventoryMovement(
  tx: TenantTransaction,
  inventoryIds: readonly string[],
  fromStatus: EquipmentStatus,
  toStatus: EquipmentStatus,
  organizationId: string,
  reason: string,
): Promise<void> {
  if (inventoryIds.length === 0 || typeof tx.equipmentMovement?.createMany !== 'function') return;
  await recordEquipmentMovements(
    tx,
    inventoryIds.map((inventoryId) => ({
      inventoryId,
      fromStatus,
      toStatus,
      fromOrgId: organizationId,
      toOrgId: organizationId,
      reason,
    })),
  );
}
