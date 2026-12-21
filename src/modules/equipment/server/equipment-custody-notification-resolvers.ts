import type { TenantTransaction } from '@/server/tenant-transaction';
import { resolveNotificationsInTx } from '@/modules/notifications/server/notification-emitter';

/** Resolve a pendência `EQUIPMENT_AWAITING_INSTALL` quando não resta hardware consignado. */
export async function resolveEquipmentAwaitingInstall(
  tx: TenantTransaction,
  params: { readonly organizationId: string; readonly actorId: string | null },
): Promise<void> {
  if (typeof tx.equipmentInventory?.count !== 'function') return;
  const remaining = await tx.equipmentInventory.count({
    where: { assignedOrgId: params.organizationId, status: 'CONSIGNADO_INTEGRADOR' },
  });
  if (remaining === 0) {
    await resolveNotificationsInTx(tx, {
      targetOrganizationId: params.organizationId,
      dedupeKey: `equipment:awaiting-install:${params.organizationId}`,
      resolvedBy: params.actorId,
    });
  }
}

/** Resolve a pendência `EQUIPMENT_RMA_OPENED` ao recolher ou baixar o hardware RMA. */
export async function resolveEquipmentRmaOpened(
  tx: TenantTransaction,
  params: { readonly serialNumber: string; readonly actorId: string | null },
): Promise<void> {
  await resolveNotificationsInTx(tx, {
    targetOrganizationId: null,
    dedupeKey: `equipment:rma:${params.serialNumber}`,
    resolvedBy: params.actorId,
  });
}
