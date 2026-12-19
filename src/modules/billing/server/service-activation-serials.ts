import type { TenantTransaction } from '@/server/tenant-transaction';

export async function collectSerialsToActivate(
  tx: TenantTransaction,
  record: {
    readonly serialNumber: string | null;
    readonly equipmentKitId: string | null;
    readonly parentItem?: { readonly serialNumber: string | null } | null;
  },
  consumerAccountId: string,
): Promise<string[]> {
  const direct = record.serialNumber?.trim() || record.parentItem?.serialNumber?.trim() || '';
  if (direct) return [direct];
  if (!record.equipmentKitId || typeof tx.contractItem?.findMany !== 'function') return [];
  const kitHardwares = await tx.contractItem.findMany({
    where: {
      equipmentKitId: record.equipmentKitId,
      consumerAccountId,
      deletedAt: null,
      serialNumber: { not: null },
    },
    select: { serialNumber: true },
  });
  return (Array.isArray(kitHardwares) ? kitHardwares : [])
    .map((hw) => hw.serialNumber?.trim() ?? '')
    .filter(Boolean);
}
