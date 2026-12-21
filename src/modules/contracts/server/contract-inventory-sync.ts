import type { TenantTransaction } from '@/server/tenant-transaction';
import { ValidationError } from '@/server/errors';
import { recordContractInventoryMovement } from './contract-inventory-movement';
import { resolveEquipmentAwaitingInstall } from '@/modules/equipment/server/equipment-custody-notification-resolvers';

export function isKhromaTrackedHardware(product: {
  readonly isHardware: boolean;
  readonly code?: string;
}): boolean {
  return product.isHardware && !(product.code?.startsWith('EXT-') ?? false);
}

async function resolveInventoryAndSyncComponents(
  tx: TenantTransaction,
  whereParent: { readonly serialNumber: string; readonly organizationId: string; readonly fromStatus: 'CONSIGNADO_INTEGRADOR' | 'INSTALADO'; readonly expectedAccountId: string | null },
  data: { readonly status: 'INSTALADO' | 'CONSIGNADO_INTEGRADOR'; readonly currentConsumerAccountId: string | null; readonly installedAt: Date | null; readonly activationStatus?: null },
): Promise<string[]> {
  if (typeof tx.equipmentInventory.findUnique !== 'function') return [];
  const parent = await tx.equipmentInventory.findUnique({
    where: { serialNumber: whereParent.serialNumber },
    select: { id: true, bundleComponents: { select: { id: true } } },
  });
  if (!parent?.id) return [];
  const compIds = parent.bundleComponents?.map((comp) => comp.id) ?? [];
  if (compIds.length > 0) {
    await tx.equipmentInventory.updateMany({
      where: {
        id: { in: compIds },
        parentInventoryId: parent.id,
        assignedOrgId: whereParent.organizationId,
        status: whereParent.fromStatus,
        currentConsumerAccountId: whereParent.expectedAccountId,
      },
      data,
    });
  }
  return [parent.id, ...compIds];
}

export async function markInventoryInstalled(
  tx: TenantTransaction,
  input: {
    readonly serialNumber: string;
    readonly organizationId: string;
    readonly consumerAccountId: string;
    readonly tracked: boolean;
    readonly now: Date;
  },
): Promise<void> {
  if (!tx.equipmentInventory) return;

  const result = await tx.equipmentInventory.updateMany({
    where: {
      serialNumber: input.serialNumber,
      assignedOrgId: input.organizationId,
      status: 'CONSIGNADO_INTEGRADOR',
      currentConsumerAccountId: null,
    },
    data: { currentConsumerAccountId: input.consumerAccountId, status: 'INSTALADO', installedAt: input.now },
  });
  if (input.tracked && result.count !== 1) {
    throw new ValidationError('Equipamento não disponível em estoque consignado (CONSIGNADO_INTEGRADOR) para instalação.', {
      serialNumber: ['Equipamento indisponível no estoque consignado.'],
    });
  }
  if (result?.count === 1) {
    const ids = await resolveInventoryAndSyncComponents(
      tx,
      { serialNumber: input.serialNumber, organizationId: input.organizationId, fromStatus: 'CONSIGNADO_INTEGRADOR', expectedAccountId: null },
      { status: 'INSTALADO', currentConsumerAccountId: input.consumerAccountId, installedAt: input.now },
    );
    await recordContractInventoryMovement(tx, ids, 'CONSIGNADO_INTEGRADOR', 'INSTALADO', input.organizationId, 'Instalação vinculada a contrato de consumidor');
    await resolveEquipmentAwaitingInstall(tx, { organizationId: input.organizationId, actorId: null });
  }
}

export async function releaseInventoryToConsigned(
  tx: TenantTransaction,
  input: { readonly serialNumber: string; readonly organizationId: string; readonly consumerAccountId: string },
): Promise<void> {
  if (!tx.equipmentInventory) return;
  const ids = await resolveInventoryAndSyncComponents(
    tx,
    { serialNumber: input.serialNumber, organizationId: input.organizationId, fromStatus: 'INSTALADO', expectedAccountId: input.consumerAccountId },
    { status: 'CONSIGNADO_INTEGRADOR', currentConsumerAccountId: null, installedAt: null, activationStatus: null },
  );
  const released = await tx.equipmentInventory.updateMany({
    where: {
      serialNumber: input.serialNumber,
      assignedOrgId: input.organizationId,
      currentConsumerAccountId: input.consumerAccountId,
      status: 'INSTALADO',
    },
    data: { status: 'CONSIGNADO_INTEGRADOR', currentConsumerAccountId: null, installedAt: null, activationStatus: null },
  });
  if (released?.count === 1) {
    await recordContractInventoryMovement(tx, ids, 'INSTALADO', 'CONSIGNADO_INTEGRADOR', input.organizationId, 'Desvinculação de contrato de consumidor');
  }
}
