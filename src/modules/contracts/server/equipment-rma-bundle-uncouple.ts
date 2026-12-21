import type { TenantTransaction } from '@/server/tenant-transaction';
import type { EquipmentStatus } from '@/modules/equipment/domain/equipment-status';
import { recordEquipmentMovements } from '@/modules/equipment/server/equipment-movement-ledger';

export interface UncoupleBundleComponentsInput {
  readonly parentInventoryId: string;
  readonly organizationId: string;
  readonly actorId: string;
  readonly oldSerial: string;
}

/**
 * Desacopla componentes saudáveis de um kit quando o equipamento pai entra em RMA,
 * sem ressuscitar itens já em `RMA_DEFEITO`/`BAIXADO` e registrando o ledger de movimento.
 */
export async function uncoupleBundleComponentsOnRma(
  tx: TenantTransaction,
  input: UncoupleBundleComponentsInput,
): Promise<void> {
  const clearData = {
    parentInventoryId: null,
    status: 'CONSIGNADO_INTEGRADOR' as const,
    currentConsumerAccountId: null,
    installedAt: null,
    activationStatus: null,
    updatedBy: input.actorId,
  };

  if (typeof tx.equipmentInventory.findMany !== 'function') {
    await tx.equipmentInventory.updateMany({
      where: {
        parentInventoryId: input.parentInventoryId,
        assignedOrgId: input.organizationId,
        status: { notIn: ['RMA_DEFEITO', 'BAIXADO'] },
      },
      data: clearData,
    });
    return;
  }

  const components = await tx.equipmentInventory.findMany({
    where: {
      parentInventoryId: input.parentInventoryId,
      assignedOrgId: input.organizationId,
      status: { notIn: ['RMA_DEFEITO', 'BAIXADO'] },
    },
    select: { id: true, status: true },
  });
  if (!Array.isArray(components) || components.length === 0) return;

  await tx.equipmentInventory.updateMany({
    where: { id: { in: components.map((comp) => comp.id) } },
    data: clearData,
  });

  if (typeof tx.equipmentMovement?.createMany === 'function') {
    await recordEquipmentMovements(
      tx,
      components.map((comp) => ({
        inventoryId: comp.id,
        fromStatus: comp.status as EquipmentStatus,
        toStatus: 'CONSIGNADO_INTEGRADOR',
        fromOrgId: input.organizationId,
        toOrgId: input.organizationId,
        actorId: input.actorId,
        reason: `Desacoplado por RMA do equipamento principal ${input.oldSerial}`,
      })),
    );
  }
}
