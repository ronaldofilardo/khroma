import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { lockConsumerAccount, reconcileConsumerAccountCrmService } from './consumer-crm-service';
import { appendToEquipmentKitInputSchema } from '../kit-types';
import { createKitEquipmentEntry } from './equipment-kit-item-service';
import {
  createEquipmentRequestsForKitAssets,
  expandKitMembers,
  type KitRequestAsset,
} from './kit-equipment-request-service';
import { createKitSharedServices } from './equipment-kit-shared-services';
import { createKitEquipmentServices } from './equipment-kit-member-services';

/** Adiciona novos equipamentos e/ou serviços compatíveis a um kit já existente. */
export async function appendToEquipmentKit(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'conta:manage');
  if (session.scope !== 'INTEGRADOR') throw new ForbiddenError('Painel exclusivo do Integrador.');

  const parsed = appendToEquipmentKitInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para atualizar o kit.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'conta:manage', async (tx) => {
    await lockConsumerAccount(tx, input.consumerAccountId);
    const kit = await tx.equipmentKit.findFirst({
      where: {
        id: input.kitId,
        consumerAccountId: input.consumerAccountId,
        organizationId: session.organizationId,
      },
      select: { id: true, name: true },
    });
    if (kit === null) throw new NotFoundError('Kit não encontrado nesta conta.');

    const existingItems = await tx.contractItem.findMany({
      where: { equipmentKitId: kit.id, parentItemId: null, replacedByItemId: null, deletedAt: null },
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
    const duplicatedService = input.serviceIds.find((serviceId) => existingServiceIds.has(serviceId));
    if (duplicatedService) {
      throw new ValidationError('Um ou mais serviços já fazem parte deste kit.', {
        serviceIds: ['Serviço já incluído no kit.'],
      });
    }

    const now = new Date();
    const members = [];
    const memberServices = [];
    const newCatalogHardwareIds: string[] = [];
    const requestAssets: KitRequestAsset[] = [];

    for (const equipment of expandKitMembers(input.items)) {
      const created = await createKitEquipmentEntry(tx, session, input.consumerAccountId, kit.id, equipment, now);
      members.push(created);
      if (equipment.serviceIds.length > 0) {
        const linked = await createKitEquipmentServices(tx, session, {
          consumerAccountId: input.consumerAccountId,
          kitId: kit.id,
          equipment: created,
          serviceIds: equipment.serviceIds,
          now,
        });
        memberServices.push(...linked);
      }
      if (equipment.kind === 'catalogRequest' && created.productId !== null) {
        requestAssets.push({ assetId: created.id, productId: created.productId });
      }
      if (equipment.kind !== 'thirdParty' && created.productId !== null) {
        newCatalogHardwareIds.push(created.productId);
      }
    }

    const requestedCount = await createEquipmentRequestsForKitAssets(
      tx, session, input.consumerAccountId, kit.name, requestAssets,
    );
    const hardwareProductIds = [...new Set([...existingHardwareIds, ...newCatalogHardwareIds])];
    const sharedServices = await createKitSharedServices(tx, session, {
      consumerAccountId: input.consumerAccountId,
      kitId: kit.id,
      kitName: kit.name,
      hardwareProductIds,
      serviceIds: input.serviceIds,
      now,
    });
    const services = [...sharedServices, ...memberServices];

    await reconcileConsumerAccountCrmService(tx, session, input.consumerAccountId, now);
    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'APPEND_EQUIPMENT_KIT',
      entityType: 'EquipmentKit',
      entityId: kit.id,
      after: { consumerAccountId: input.consumerAccountId, name: kit.name, members, services },
    });

    return { kit, members, services, requestedCount };
  }, { timeout: 30_000 });
}
