import type { TenantTransaction } from '@/server/tenant-transaction';
import { ValidationError } from '@/server/errors';

export function isKhromaTrackedHardware(product: {
  readonly isHardware: boolean;
  readonly code?: string;
}): boolean {
  return product.isHardware && !(product.code?.startsWith('EXT-') ?? false);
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
    data: {
      currentConsumerAccountId: input.consumerAccountId,
      status: 'INSTALADO',
      installedAt: input.now,
    },
  });

  if (input.tracked && result.count !== 1) {
    throw new ValidationError(
      'Equipamento não disponível em estoque consignado (CONSIGNADO_INTEGRADOR) para instalação.',
      { serialNumber: ['Equipamento indisponível no estoque consignado.'] },
    );
  }
}

export async function releaseInventoryToConsigned(
  tx: TenantTransaction,
  input: {
    readonly serialNumber: string;
    readonly organizationId: string;
    readonly consumerAccountId: string;
  },
): Promise<void> {
  if (!tx.equipmentInventory) return;

  await tx.equipmentInventory.updateMany({
    where: {
      serialNumber: input.serialNumber,
      assignedOrgId: input.organizationId,
      currentConsumerAccountId: input.consumerAccountId,
      status: 'INSTALADO',
    },
    data: {
      status: 'CONSIGNADO_INTEGRADOR',
      currentConsumerAccountId: null,
      installedAt: null,
      activationStatus: null,
    },
  });
}
