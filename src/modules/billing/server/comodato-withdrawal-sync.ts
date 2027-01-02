import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordEquipmentMovements } from '@/modules/equipment/server/equipment-movement-ledger';
import type { EquipmentStatus } from '@/modules/equipment/domain/equipment-status';
import { emitXeqmateSignalsForItems } from '@/modules/equipment/server/xeqmate-signal-emitter';

/**
 * Efeitos operacionais na retirada de equipamento em comodato:
 * - registra EquipmentMovement para trilha física;
 * - desliga ContractItem vinculado (por contractItemId OU serialNumber);
 * - emite sinal de revogação XeqMate.
 */
export async function syncWithdrawalInventoryAndContracts(
  tx: TenantTransaction,
  params: {
    readonly organizationId: string;
    readonly inventoryId: string;
    readonly serialNumber: string;
    readonly previousStatus: EquipmentStatus;
    readonly contractItemId: string | null;
    readonly actorUserId: string;
    readonly reason: string;
  },
): Promise<void> {
  if (typeof tx.equipmentMovement?.createMany === 'function') {
    await recordEquipmentMovements(tx, [{
      inventoryId: params.inventoryId,
      fromStatus: params.previousStatus,
      toStatus: 'CONSIGNADO_INTEGRADOR',
      fromOrgId: params.organizationId,
      toOrgId: params.organizationId,
      actorId: params.actorUserId,
      reason: params.reason,
    }]);
  }
  if (typeof tx.contractItem?.findMany !== 'function' || typeof tx.contractItem?.updateMany !== 'function') {
    return;
  }

  const orFilters = [
    ...(params.contractItemId ? [{ id: params.contractItemId }, { parentItemId: params.contractItemId }] : []),
    ...(!params.contractItemId && params.serialNumber ? [{ serialNumber: params.serialNumber }] : []),
  ];
  if (orFilters.length === 0) return;

  const targets = await tx.contractItem.findMany({
    where: { organizationId: params.organizationId, deletedAt: null, OR: orFilters },
    select: { id: true },
  });
  const targetIds = (Array.isArray(targets) ? targets : []).map((row) => row.id);
  if (targetIds.length === 0) return;

  await tx.contractItem.updateMany({
    where: { id: { in: targetIds }, organizationId: params.organizationId },
    data: { status: 'DESLIGADO', activationStatus: 'DESATIVADO', updatedBy: params.actorUserId },
  });
  await emitXeqmateSignalsForItems(tx, {
    contractItemIds: targetIds,
    trigger: 'MANUALLY_DISABLED',
    authorized: false,
    status: 'MANUALLY_DISABLED',
    reason: params.reason,
  });
}
