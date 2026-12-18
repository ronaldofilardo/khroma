import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import type { CreatedKitEquipment } from '../kit-types';
import { resolveOrPersistAccountTermMonths } from './account-term-persist';
import type { KitBatchContext } from './kit-batch-preload';
import { preloadHardwareServiceLinks } from './kit-hardware-service-links';
import { createKitEquipmentServices } from './equipment-kit-member-services';
import { migrateRmaChildServices } from './equipment-rma-services-migration';

type RmaServiceSyncInput = {
  readonly oldItemId: string;
  readonly replacement: CreatedKitEquipment;
  readonly consumerAccountId: string;
  readonly kitId: string;
  readonly now: Date;
};

async function buildRmaBatchContext(
  tx: TenantTransaction,
  hardwareId: string | null,
  contractTermMonths: number,
) {
  const { allowedServicesByHardwareId, requiredServiceIdsByHardwareId } =
    await preloadHardwareServiceLinks(tx, hardwareId ? [hardwareId] : []);
  const requiredIds = [...(requiredServiceIdsByHardwareId.get(hardwareId ?? '') ?? [])];

  let batchContext: KitBatchContext | null = null;
  if (requiredIds.length === 0) {
    batchContext = {
      productsById: new Map(),
      allowedServicesByHardwareId,
      requiredServiceIdsByHardwareId,
      contractTermMonths,
    };
  } else if (typeof tx.product?.findMany === 'function') {
    const products = await tx.product.findMany({
      where: { id: { in: requiredIds }, active: true, deletedAt: null },
      select: {
        id: true,
        code: true,
        name: true,
        isHardware: true,
        licensePrices: { select: { termMonths: true, amount: true, validFrom: true, validTo: true } },
      },
    });
    if (Array.isArray(products)) {
      batchContext = {
        productsById: new Map(products.map((prod) => [prod.id, prod])),
        allowedServicesByHardwareId,
        requiredServiceIdsByHardwareId,
        contractTermMonths,
      };
    }
  }

  const preloadedLinks = {
    allowedServiceIds: hardwareId ? (allowedServicesByHardwareId?.get(hardwareId) ?? null) : null,
    requiredServiceIds: hardwareId ? (requiredServiceIdsByHardwareId.get(hardwareId) ?? new Set()) : new Set<string>(),
  };
  return { batchContext, preloadedLinks };
}

/**
 * Consolida o pré-carregamento de compatibilidade/prazo do RMA em uma única consulta
 * e sincroniza serviços migrados + serviços básicos obrigatórios do equipamento substituto.
 */
export async function syncRmaEquipmentServices(
  tx: TenantTransaction,
  session: Session,
  input: RmaServiceSyncInput,
) {
  const contractTermMonths = await resolveOrPersistAccountTermMonths(tx, input.consumerAccountId);
  const { batchContext, preloadedLinks } = await buildRmaBatchContext(
    tx,
    input.replacement.productId,
    contractTermMonths,
  );
  const migratedServices = await migrateRmaChildServices(tx, session, {
    oldItemId: input.oldItemId,
    newItemId: input.replacement.id,
    newProductId: input.replacement.productId,
    consumerAccountId: input.consumerAccountId,
    kitId: input.kitId,
    now: input.now,
    preloadedLinks,
  });
  const requiredServices = await createKitEquipmentServices(tx, session, {
    consumerAccountId: input.consumerAccountId,
    kitId: input.kitId,
    equipment: input.replacement,
    serviceIds: [],
    now: input.now,
    ...(batchContext ? { batchContext } : {}),
  });
  return { migratedServices, requiredServices };
}
