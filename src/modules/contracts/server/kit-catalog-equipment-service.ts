import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { NotFoundError } from '@/server/errors';
import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';
import { assertHardwareSerialAvailable } from './contract-item-serial-service';
import { isKhromaTrackedHardware, markInventoryInstalled } from './contract-inventory-sync';
import type { KitEquipmentInput, CreatedKitEquipment } from '../kit-types';
import type { KitBatchContext } from './kit-batch-preload';

/**
 * Cria o item de equipamento de catálogo dentro de um kit de consumidor.
 * Sempre nasce DESLIGADO: a ligação acontece só pelo toggle, que dispara a
 * solicitação da 1ª licença (Etapa 1 do fluxo manual).
 */
export async function createCatalogEquipment(
  tx: TenantTransaction,
  session: Session,
  consumerAccountId: string,
  equipmentKitId: string,
  input: Extract<KitEquipmentInput, { kind: 'catalog' }>,
  now: Date,
  batchContext?: KitBatchContext | null,
): Promise<CreatedKitEquipment> {
  const product = batchContext
    ? (batchContext.productsById.get(input.productId) ?? null)
    : await tx.product.findFirst({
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
      equipmentKitId: equipmentKitId,
      description: input.description,
      serialNumber: input.serialNumber,
      status: 'DESLIGADO',
      activationStatus: 'DESATIVADO',
      enabledAt: null,
      disabledAt: now,
    },
  });

  return { id: asset.id, productId: product.id, productCode: product.code, status: 'DESLIGADO' };
}
