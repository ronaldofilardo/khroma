import type { TenantTransaction } from '@/server/tenant-transaction';
import type { EquipmentStatus } from '../domain/equipment-status';

export type ReturnComponentEntry = {
  readonly id: string;
  readonly serialNumber: string;
  readonly status: string;
};

export function buildReturnCustodyPayload(
  status: EquipmentStatus,
  userId: string,
  clearDistributor: boolean,
) {
  return {
    status,
    assignedOrgId: null,
    currentConsumerAccountId: null,
    installedAt: null,
    activationStatus: null,
    parentInventoryId: null,
    ...(clearDistributor ? { distributorOrgId: null } : {}),
    updatedBy: userId,
  };
}

export async function releaseReturnedComponents(
  tx: TenantTransaction,
  components: readonly ReturnComponentEntry[],
  healthyTarget: EquipmentStatus,
  clearDistributor: boolean,
  userId: string,
) {
  const healthy = components.filter((comp) => comp.status !== 'RMA_DEFEITO' && comp.status !== 'BAIXADO');
  const defective = components.filter((comp) => comp.status === 'RMA_DEFEITO' || comp.status === 'BAIXADO');

  if (healthy.length > 0) {
    await tx.equipmentInventory.updateMany({
      where: { id: { in: healthy.map((comp) => comp.id) }, status: { notIn: ['RMA_DEFEITO', 'BAIXADO'] } },
      data: buildReturnCustodyPayload(healthyTarget, userId, clearDistributor),
    });
  }
  if (defective.length > 0) {
    await tx.equipmentInventory.updateMany({
      where: { id: { in: defective.map((comp) => comp.id) } },
      data: {
        parentInventoryId: null, assignedOrgId: null, currentConsumerAccountId: null,
        installedAt: null, activationStatus: null, updatedBy: userId,
      },
    });
  }
  return { healthy, defective };
}
