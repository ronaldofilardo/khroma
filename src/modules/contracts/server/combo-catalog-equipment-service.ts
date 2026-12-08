import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { NotFoundError } from '@/server/errors';
import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';
import { assertHardwareSerialAvailable } from './contract-item-serial-service';
import { isKhromaTrackedHardware, markInventoryInstalled } from './contract-inventory-sync';
import type { ComboEquipmentInput, CreatedComboEquipment } from '../combo-types';

/**
 * Cria o item de equipamento de catálogo dentro de um combo de consumidor.
 * Sempre nasce DESLIGADO: a ligação acontece só pelo toggle, que dispara a
 * solicitação da 1ª licença (Etapa 1 do fluxo manual).
 */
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
    },
  });
  if (!product?.isHardware || product.code === CRM_APP_SERVICE_CODE) {
    throw new NotFoundError('Equipamento homologado não encontrado.');
  }

  await assertHardwareSerialAvailable(tx, product, input.serialNumber, session.organizationId);

  await markInventoryInstalled(tx, {
    serialNumber: input.serialNumber,
    organizationId: session.organizationId,
    consumerAccountId,
    tracked: isKhromaTrackedHardware(product),
    now,
  });

  const asset = await tx.contractItem.create({
    data: {
      organizationId: session.organizationId,
      consumerAccountId,
      productId: product.id,
      equipmentComboId,
      description: input.description,
      serialNumber: input.serialNumber,
      status: 'DESLIGADO',
      enabledAt: null,
      disabledAt: now,
    },
  });

  return { id: asset.id, productId: product.id, productCode: product.code, status: 'DESLIGADO' };
}
