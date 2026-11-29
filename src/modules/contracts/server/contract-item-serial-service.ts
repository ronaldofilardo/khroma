import type { TenantTransaction } from '@/server/tenant-transaction';
import { ValidationError } from '@/server/errors';

/** Hardware exige S/N informado e não licenciado em outro cliente. */
export async function assertHardwareSerialAvailable(
  tx: TenantTransaction,
  product: { readonly isHardware: boolean },
  serialNumber: string | null,
  organizationId?: string,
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
      select: { assignedOrgId: true, status: true },
    });
    if (inv) {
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
    }
  }

  const duplicateAsset = await tx.contractItem.findFirst({
    where: { serialNumber, status: 'LIGADO' },
    include: {
      consumerAccount: { select: { name: true } },
      product: { select: { name: true } },
    },
  });
  if (duplicateAsset) {
    throw new ValidationError(
      `O Número de Série (S/N) "${serialNumber}" já está ativo no cliente "${duplicateAsset.consumerAccount.name}" (${duplicateAsset.product.name}).`,
      { serialNumber: ['Número de série duplicado já em uso por outro cliente.'] },
    );
  }
}
