import type { TenantTransaction } from '@/server/tenant-transaction';

export async function findEquipmentBySerial(
  tx: TenantTransaction,
  serialNumber: string,
) {
  return tx.equipmentInventory.findUnique({
    where: { serialNumber },
    include: {
      product: { select: { id: true, code: true, name: true, isHardware: true } },
      assignedOrg: { select: { id: true, name: true, kind: true } },
      currentConsumerAccount: { select: { id: true, name: true } },
    },
  });
}
