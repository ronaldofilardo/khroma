import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { upsertActiveMarginForProductsInTx } from '@/modules/billing/server/integrator-margin-upsert-tx';
import { lockConsumerAccount, reconcileConsumerAccountCrmService } from './consumer-crm-service';
import { appendToEquipmentKitInputSchema } from '../kit-types';
import { createEquipmentRequestsForKitAssets, expandKitMembers } from './kit-equipment-request-service';
import { createKitSharedServices } from './equipment-kit-shared-services';
import { preloadKitBatchContext } from './kit-batch-preload';
import { createKitMembersBatchInTx, loadExistingKitConstraints } from './equipment-kit-append-helper';
import { resolveOrPersistAccountTermMonths } from './account-term-persist';

type KitMarginOptions = {
  readonly marginPercent?: number;
  readonly includeProducts: boolean;
};

/** Adiciona novos equipamentos e/ou serviços compatíveis a um kit já existente. */
export async function appendToEquipmentKit(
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

  const parsed = appendToEquipmentKitInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para atualizar o kit.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'conta:manage', async (tx) => {
    await lockConsumerAccount(tx, input.consumerAccountId);
    const kit = await tx.equipmentKit.findFirst({
      where: { id: input.kitId, consumerAccountId: input.consumerAccountId, organizationId: session.organizationId },
      select: { id: true, name: true },
    });
    if (kit === null) throw new NotFoundError('Kit não encontrado nesta conta.');

    const { existingHardwareIds } = await loadExistingKitConstraints(tx, kit.id, input.serviceIds);
    const now = new Date();
    const termMonths = await resolveOrPersistAccountTermMonths(tx, input.consumerAccountId, input.contractTermMonths);
    const expanded = expandKitMembers(input.items);
    const batchContext = await preloadKitBatchContext(tx, expanded, input.serviceIds, termMonths);
    const { members, memberServices, catalogHardwareProductIds, requestAssets } =
      await createKitMembersBatchInTx(tx, session, input.consumerAccountId, kit.id, expanded, batchContext, now);

    if (input.serviceIds.some((serviceId) => memberServices.some((service) => service.productId === serviceId))) {
      throw new ValidationError('Um serviço já incluído em um equipamento não pode ser cobrado novamente como compartilhado.', {
        serviceIds: ['Serviço já incluído como serviço básico ou individual do equipamento.'],
      });
    }

    const requestedCount = await createEquipmentRequestsForKitAssets(
      tx, session, input.consumerAccountId, kit.name, requestAssets,
    );
    const hardwareProductIds = [...new Set([...existingHardwareIds, ...catalogHardwareProductIds])];
    const sharedServices = await createKitSharedServices(tx, session, {
      consumerAccountId: input.consumerAccountId, kitId: kit.id, kitName: kit.name,
      hardwareProductIds, serviceIds: input.serviceIds, now, ...(batchContext ? { batchContext } : {}),
    });
    const services = [...sharedServices, ...memberServices];

    await reconcileConsumerAccountCrmService(tx, session, input.consumerAccountId, now);
    if (margin && session.role === 'INTEGRADOR') {
      const productIds = [...members.map((member) => member.productId), ...services.map((srv) => srv.productId)]
        .filter((id): id is string => typeof id === 'string');
      await upsertActiveMarginForProductsInTx(tx, session, {
        consumerAccountId: input.consumerAccountId, productIds,
        includeProducts: margin.includeProducts, marginPercent: margin.marginPercent,
      });
    }
    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'APPEND_EQUIPMENT_KIT', entityType: 'EquipmentKit', entityId: kit.id,
      after: { consumerAccountId: input.consumerAccountId, name: kit.name, members, services },
    });

    return { kit, members, services, requestedCount };
  }, { timeout: 30_000 });
}
