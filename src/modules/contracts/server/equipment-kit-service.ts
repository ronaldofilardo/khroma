import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { upsertActiveMarginForProductsInTx } from '@/modules/billing/server/integrator-margin-upsert-tx';
import { lockConsumerAccount, reconcileConsumerAccountCrmService } from './consumer-crm-service';
import { createEquipmentKitInputSchema } from '../kit-types';
import { createEquipmentRequestsForKitAssets, expandKitMembers } from './kit-equipment-request-service';
import { createKitSharedServices } from './equipment-kit-shared-services';
import { preloadKitBatchContext } from './kit-batch-preload';
import { createKitMembersBatchInTx } from './equipment-kit-append-helper';
import { resolveOrPersistAccountTermMonths } from './account-term-persist';

type KitMarginOptions = {
  readonly marginPercent?: number;
  readonly includeProducts: boolean;
};

export async function createEquipmentKit(
  session: Session,
  rawInput: unknown,
  margin?: KitMarginOptions,
) {
  assertAuthorized(session, 'conta:manage');
  if (session.scope !== 'INTEGRADOR') throw new ForbiddenError('Painel exclusivo do Integrador.');
  if (margin && session.role === 'INTEGRADOR') {
    assertAuthorized(session, 'margin:create');
    assertAuthorized(session, 'margin:activate');
  }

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
    const termMonths = await resolveOrPersistAccountTermMonths(tx, account.id, input.contractTermMonths);
    const kit = await tx.equipmentKit.create({
      data: { organizationId: session.organizationId, consumerAccountId: account.id, name: input.name },
    });
    const expanded = expandKitMembers(input.items);
    const batchContext = await preloadKitBatchContext(tx, expanded, input.serviceIds, termMonths);
    const { members, memberServices, catalogHardwareProductIds, requestAssets } =
      await createKitMembersBatchInTx(tx, session, account.id, kit.id, expanded, batchContext, now);

    if (input.serviceIds.some((serviceId) => memberServices.some((service) => service.productId === serviceId))) {
      throw new ValidationError('Um serviço já incluído em um equipamento não pode ser cobrado novamente como compartilhado.', {
        serviceIds: ['Serviço já incluído como serviço básico ou individual do equipamento.'],
      });
    }

    const requestedCount = await createEquipmentRequestsForKitAssets(
      tx, session, account.id, kit.name, requestAssets,
    );
    const hardwareProductIds = [...new Set(catalogHardwareProductIds)];
    const sharedServices = await createKitSharedServices(tx, session, {
      consumerAccountId: account.id, kitId: kit.id, kitName: kit.name,
      hardwareProductIds, serviceIds: input.serviceIds, now, ...(batchContext ? { batchContext } : {}),
    });
    const services = [...sharedServices, ...memberServices];

    await reconcileConsumerAccountCrmService(tx, session, account.id, now);
    if (margin && session.role === 'INTEGRADOR') {
      const productIds = [...members.map((member) => member.productId), ...services.map((srv) => srv.productId)]
        .filter((id): id is string => typeof id === 'string');
      await upsertActiveMarginForProductsInTx(tx, session, {
        consumerAccountId: account.id, productIds,
        includeProducts: margin.includeProducts, marginPercent: margin.marginPercent,
      });
    }
    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'CREATE_EQUIPMENT_KIT', entityType: 'EquipmentKit', entityId: kit.id,
      after: { consumerAccountId: account.id, name: kit.name, members, services },
    });

    return { kit, members, services, requestedCount };
  }, { timeout: 30_000 });
}
