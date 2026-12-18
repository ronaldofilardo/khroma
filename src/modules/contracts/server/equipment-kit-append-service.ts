import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { upsertActiveMarginForProductsInTx } from '@/modules/billing/server/integrator-margin-upsert-tx';
import { lockConsumerAccount, reconcileConsumerAccountCrmService } from './consumer-crm-service';
import { appendToEquipmentKitInputSchema } from '../kit-types';
import { expandKitMembers } from './kit-equipment-request-service';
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
      where: { id: input.kitId, consumerAccountId: input.consumerAccountId, organizationId: session.organizationId, deletedAt: null },
      select: { id: true, name: true },
    });
    if (kit === null) throw new NotFoundError('Kit não encontrado nesta conta.');

    const { existingHardwareIds, existingHardwareCount, existingSharedServiceIds } = await loadExistingKitConstraints(
      tx,
      kit.id,
      input.serviceIds,
    );
    const now = new Date();
    const termMonths = await resolveOrPersistAccountTermMonths(tx, input.consumerAccountId, input.contractTermMonths);
    const expanded = expandKitMembers(input.items);
    if (existingHardwareCount + expanded.length > 20) {
      throw new ValidationError('O kit pode conter no máximo 20 equipamentos no total.', {
        items: ['Limite máximo de 20 equipamentos por kit.'],
      });
    }
    const batchContext = await preloadKitBatchContext(tx, expanded, input.serviceIds, termMonths);
    const { members, memberServices, catalogHardwareProductIds } =
      await createKitMembersBatchInTx(tx, session, input.consumerAccountId, kit.id, expanded, batchContext, now);

    if (memberServices.some((service) => existingSharedServiceIds.has(service.productId))) {
      throw new ValidationError(
        'Um serviço básico do equipamento já existe como serviço compartilhado neste kit.',
        { items: ['Remova o serviço compartilhado duplicado antes de adicionar este equipamento ao kit.'] },
      );
    }
    if (input.serviceIds.some((serviceId) => memberServices.some((service) => service.productId === serviceId))) {
      throw new ValidationError('Um serviço já incluído em um equipamento não pode ser cobrado novamente como compartilhado.', {
        serviceIds: ['Serviço já incluído como serviço básico ou individual do equipamento.'],
      });
    }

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

    return { kit, members, services };
  }, { timeout: 30_000 });
}
