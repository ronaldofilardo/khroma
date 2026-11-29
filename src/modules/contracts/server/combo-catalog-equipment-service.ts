import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { NotFoundError, ValidationError } from '@/server/errors';
import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-vigency-rules';
import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';
import { assertHardwareSerialAvailable } from './contract-item-serial-service';
import type { ComboEquipmentInput, CreatedComboEquipment } from '../combo-types';

/** Cria o item de equipamento de catálogo dentro de um combo de consumidor. */
export async function createCatalogEquipment(
  tx: TenantTransaction,
  session: Session,
  consumerAccountId: string,
  equipmentComboId: string,
  input: Extract<ComboEquipmentInput, { kind: 'catalog' }>,
  now: Date,
): Promise<CreatedComboEquipment> {
  const product = await tx.product.findFirst({
    where: { id: input.productId, active: true, deletedAt: null },
    select: {
      id: true,
      code: true,
      name: true,
      isHardware: true,
      licensePrices: { orderBy: { validFrom: 'desc' } },
    },
  });
  if (!product?.isHardware || product.code === CRM_APP_SERVICE_CODE) {
    throw new NotFoundError('Equipamento homologado não encontrado.');
  }

  await assertHardwareSerialAvailable(tx, product, input.serialNumber, session.organizationId);
  const price = findCurrentLicensePrice(product.licensePrices, now);
  if (input.status === 'LIGADO' && price === null) {
    throw new ValidationError(`O equipamento "${product.name}" não possui preço vigente.`);
  }

  await tx.equipmentInventory.updateMany({
    where: { serialNumber: input.serialNumber, assignedOrgId: session.organizationId },
    data: { currentConsumerAccountId: consumerAccountId, status: 'INSTALADO', installedAt: now },
  });

  const asset = await tx.contractItem.create({
    data: {
      organizationId: session.organizationId,
      consumerAccountId,
      productId: product.id,
      equipmentComboId,
      description: input.description,
      serialNumber: input.serialNumber,
      status: input.status,
      enabledAt: input.status === 'LIGADO' ? now : null,
      disabledAt: input.status === 'LIGADO' ? null : now,
    },
  });

  return { id: asset.id, productId: product.id, productCode: product.code, status: input.status };
}
