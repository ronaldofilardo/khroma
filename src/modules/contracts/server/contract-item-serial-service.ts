import type { TenantTransaction } from '@/server/tenant-transaction';
import { ValidationError } from '@/server/errors';
import { isKhromaTrackedHardware } from './contract-inventory-sync';

type InventoryRecordSnapshot = {
  readonly assignedOrgId: string | null;
  readonly status: string;
  readonly currentConsumerAccountId: string | null;
  readonly parentInventoryId: string | null;
};

function assertInventoryEligible(
  inv: InventoryRecordSnapshot,
  serialNumber: string,
  organizationId: string,
): void {
  if (inv.assignedOrgId !== organizationId) {
    throw new ValidationError(
      `O Número de Série (S/N) "${serialNumber}" não está consignado à sua organização de integrador.`,
      { serialNumber: ['Equipamento não consignado ao seu integrador.'] },
    );
  }
  if (inv.status === 'RMA_DEFEITO' || inv.status === 'BAIXADO') {
    throw new ValidationError(
      `O Número de Série (S/N) "${serialNumber}" está inativo ou baixado por defeito (RMA).`,
      { serialNumber: ['Equipamento baixado por RMA.'] },
    );
  }
  if (inv.parentInventoryId !== null) {
    throw new ValidationError(
      'Componentes acoplados a uma personalização não podem ser instalados avulsos.',
      { serialNumber: ['Componente acoplado a personalização.'] },
    );
  }
  if (inv.status !== 'CONSIGNADO_INTEGRADOR' || inv.currentConsumerAccountId !== null) {
    throw new ValidationError(
      'O equipamento precisa estar recebido em CONSIGNADO_INTEGRADOR e livre para ser instalado.',
      { serialNumber: ['Equipamento indisponível para instalação.'] },
    );
  }
}

/** Hardware exige S/N informado, consignado ao integrador e livre de uso. */
export async function assertHardwareSerialAvailable(
  tx: TenantTransaction,
  product: { readonly isHardware: boolean; readonly code?: string },
  serialNumber: string | null,
  organizationId?: string,
  excludeItemId?: string,
): Promise<void> {
  if (!product.isHardware) return;

  if (!serialNumber) {
    throw new ValidationError('O Número de Série (S/N) é obrigatório para equipamentos físicos.', {
      serialNumber: ['Informe o Número de Série (S/N) do equipamento.'],
    });
  }

  if (tx.equipmentInventory && organizationId) {
    const inv = await tx.equipmentInventory.findUnique({
      where: { serialNumber },
      select: { assignedOrgId: true, status: true, currentConsumerAccountId: true, parentInventoryId: true },
    });
    if (!inv && isKhromaTrackedHardware(product)) {
      throw new ValidationError(
        `O Número de Série (S/N) "${serialNumber}" não foi encontrado no estoque consignado da sua organização.`,
        { serialNumber: ['Equipamento não encontrado no estoque consignado.'] },
      );
    }
    if (inv) assertInventoryEligible(inv, serialNumber, organizationId);
  }

  const duplicateAsset = await tx.contractItem.findFirst({
    where: {
      serialNumber,
      status: 'LIGADO',
      deletedAt: null,
      ...(excludeItemId ? { id: { not: excludeItemId } } : {}),
    },
    include: { consumerAccount: { select: { name: true } }, product: { select: { name: true } } },
  });
  if (duplicateAsset) {
    throw new ValidationError(
      `O Número de Série (S/N) "${serialNumber}" já está ativo no cliente "${duplicateAsset.consumerAccount.name}" (${duplicateAsset.product.name}).`,
      { serialNumber: ['Número de série duplicado já em uso por outro cliente.'] },
    );
  }
}
