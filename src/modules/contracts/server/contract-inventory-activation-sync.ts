import type { ActivationStatus } from '@prisma/client';
import type { TenantTransaction } from '@/server/tenant-transaction';

export async function syncInventoryActivationStatus(
  tx: TenantTransaction,
  organizationId: string,
  serialNumber: string | null | undefined,
  activationStatus: ActivationStatus,
): Promise<void> {
  const trimmed = serialNumber?.trim() ?? '';
  if (trimmed === '' || !tx.equipmentInventory) return;

  await tx.equipmentInventory.updateMany({
    where: { serialNumber: trimmed, assignedOrgId: organizationId },
    data: { activationStatus },
  });
}
