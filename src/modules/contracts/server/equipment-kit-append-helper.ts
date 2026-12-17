import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { ValidationError } from '@/server/errors';
import type { KitMemberInput } from '../kit-types';
import type { KitBatchContext } from './kit-batch-preload';
import { createKitEquipmentEntry } from './equipment-kit-item-service';
import { createKitEquipmentServices } from './equipment-kit-member-services';
import type { KitRequestAsset } from './kit-equipment-request-service';

/** Carrega hardwares existentes e impede duplicar serviços compartilhados ou filhos no kit (M10). */
export async function loadExistingKitConstraints(
  tx: TenantTransaction,
  kitId: string,
  incomingServiceIds: readonly string[],
) {
  const existingItems = await tx.contractItem.findMany({
    where: { equipmentKitId: kitId, replacedByItemId: null, deletedAt: null },
    select: { productId: true, product: { select: { isHardware: true } } },
  });
  const existingHardwareIds = existingItems
    .filter((entry) => entry.product?.isHardware && entry.productId !== null)
    .map((entry) => entry.productId!);
  const existingServiceIds = new Set(
    existingItems
      .filter((entry) => entry.product && !entry.product.isHardware && entry.productId !== null)
      .map((entry) => entry.productId!),
  );
  const duplicatedService = incomingServiceIds.find((serviceId) => existingServiceIds.has(serviceId));
  if (duplicatedService) {
    throw new ValidationError('Um ou mais serviços já fazem parte deste kit.', {
      serviceIds: ['Serviço já incluído no kit.'],
    });
  }
  return { existingHardwareIds };
}

/** Cria membros e serviços vinculados do kit reutilizando o contexto pré-carregado (sem N+1). */
export async function createKitMembersBatchInTx(
  tx: TenantTransaction,
  session: Session,
  consumerAccountId: string,
  kitId: string,
  expanded: readonly KitMemberInput[],
  batchContext: KitBatchContext | null,
  now: Date,
) {
  const members = [];
  const memberServices = [];
  const catalogHardwareProductIds: string[] = [];
  const requestAssets: KitRequestAsset[] = [];

  for (const equipment of expanded) {
    const created = batchContext
      ? await createKitEquipmentEntry(tx, session, consumerAccountId, kitId, equipment, now, batchContext)
      : await createKitEquipmentEntry(tx, session, consumerAccountId, kitId, equipment, now);
    members.push(created);
    if (equipment.kind !== 'thirdParty' || equipment.serviceIds.length > 0) {
      const linked = await createKitEquipmentServices(tx, session, {
        consumerAccountId,
        kitId,
        equipment: created,
        serviceIds: equipment.serviceIds,
        now,
        ...(batchContext ? { batchContext } : {}),
      });
      memberServices.push(...linked);
    }
    if (equipment.kind === 'catalogRequest' && created.productId !== null) {
      requestAssets.push({ assetId: created.id, productId: created.productId });
    }
    if (equipment.kind !== 'thirdParty' && created.productId !== null) {
      catalogHardwareProductIds.push(created.productId);
    }
  }

  return { members, memberServices, catalogHardwareProductIds, requestAssets };
}
