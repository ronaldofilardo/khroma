import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { lockConsumerAccount, reconcileConsumerAccountCrmService } from './consumer-crm-service';
import { createEquipmentKitInputSchema } from '../kit-types';
import { createKitEquipmentEntry } from './equipment-kit-item-service';
import {
  createEquipmentRequestsForKitAssets,
  expandKitMembers,
  type KitRequestAsset,
} from './kit-equipment-request-service';
import { createKitSharedServices } from './equipment-kit-shared-services';
import { createKitEquipmentServices } from './equipment-kit-member-services';
import { preloadKitBatchContext } from './kit-batch-preload';

export async function createEquipmentKit(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'conta:manage');
  if (session.scope !== 'INTEGRADOR') throw new ForbiddenError('Painel exclusivo do Integrador.');

  const parsed = createEquipmentKitInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para o kit.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'conta:manage', async (tx) => {
    await lockConsumerAccount(tx, input.consumerAccountId);
    const account = await tx.consumerAccount.findFirst({
      where: { id: input.consumerAccountId, organizationId: session.organizationId, deletedAt: null },
      select: { id: true },
    });
    if (account === null) throw new NotFoundError('Conta de cliente não encontrada.');

    const now = new Date();
    const kit = await tx.equipmentKit.create({
      data: { organizationId: session.organizationId, consumerAccountId: account.id, name: input.name },
    });
    const members = [];
    const memberServices = [];
    const catalogHardwareProductIds: string[] = [];
    const requestAssets: KitRequestAsset[] = [];
    const expanded = expandKitMembers(input.items);
    const batchContext = await preloadKitBatchContext(tx, expanded, input.serviceIds);
    for (const equipment of expanded) {
      const created = batchContext
        ? await createKitEquipmentEntry(tx, session, account.id, kit.id, equipment, now, batchContext)
        : await createKitEquipmentEntry(tx, session, account.id, kit.id, equipment, now);
      members.push(created);
      if (equipment.serviceIds.length > 0) {
        const linked = await createKitEquipmentServices(tx, session, {
          consumerAccountId: account.id,
          kitId: kit.id,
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
    const requestedCount = await createEquipmentRequestsForKitAssets(
      tx, session, account.id, kit.name, requestAssets,
    );
    const hardwareProductIds = [...new Set(catalogHardwareProductIds)];
    const sharedServices = await createKitSharedServices(tx, session, {
      consumerAccountId: account.id,
      kitId: kit.id,
      kitName: kit.name,
      hardwareProductIds,
      serviceIds: input.serviceIds,
      now,
      ...(batchContext ? { batchContext } : {}),
    });
    const services = [...sharedServices, ...memberServices];

    await reconcileConsumerAccountCrmService(tx, session, account.id, now);
    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'CREATE_EQUIPMENT_KIT',
      entityType: 'EquipmentKit',
      entityId: kit.id,
      after: { consumerAccountId: account.id, name: kit.name, members, services },
    });

    return { kit, members, services, requestedCount };
  }, { timeout: 30_000 });
}
