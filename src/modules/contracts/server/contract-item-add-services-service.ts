import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { addAccountServicesInputSchema } from '@/modules/contracts/contract-item-schemas';
import { assertIntegratorScope } from './integrator-scope-guard';
import { CRM_APP_SERVICE_CODE, reconcileConsumerAccountCrmService } from './consumer-crm-service';
import {
  assertAccountHasEquipmentForStandaloneService,
  assertParentItemValid,
} from './contract-item-parent-validation';

/**
 * Adiciona um ou mais serviços Khroma a qualquer momento à conta do consumidor,
 * acoplados a um equipamento pai (Khroma ou Não Khroma) ou como serviço avulso.
 */
export async function addAccountServices(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'conta:manage');
  assertIntegratorScope(session);

  const parsed = addAccountServicesInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para serviços.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;
  const uniqueIds = Array.from(new Set(input.serviceIds));

  return executeTenantTransaction(session, 'conta:manage', async (tx) => {
    const account = await tx.consumerAccount.findFirst({
      where: { id: input.consumerAccountId, organizationId: session.organizationId, deletedAt: null },
      select: { id: true },
    });
    if (account === null) throw new NotFoundError('Conta de consumidor não encontrada.');

    const services = await tx.product.findMany({
      where: {
        id: { in: uniqueIds },
        deletedAt: null,
        active: true,
        isHardware: false,
        code: { not: CRM_APP_SERVICE_CODE },
      },
      select: { id: true, code: true, name: true, isHardware: true },
    });
    if (services.length !== uniqueIds.length) {
      throw new ValidationError('Um ou mais serviços selecionados são inválidos ou inativos.', {
        serviceIds: ['Selecione apenas serviços ativos do catálogo Khroma.'],
      });
    }

    const serviceById = new Map(services.map((srv) => [srv.id, srv]));
    for (const serviceId of uniqueIds) {
      const srv = serviceById.get(serviceId)!;
      await assertAccountHasEquipmentForStandaloneService(tx, srv, input.parentItemId, account.id);
      await assertParentItemValid(tx, srv, input.parentItemId, account.id);
    }

    const now = new Date();
    for (const serviceId of uniqueIds) {
      const srv = serviceById.get(serviceId)!;
      const created = await tx.contractItem.create({
        data: {
          organizationId: session.organizationId,
          consumerAccountId: account.id,
          productId: srv.id,
          parentItemId: input.parentItemId ?? null,
          description: srv.name.slice(0, 200),
          status: 'DESLIGADO',
          activationStatus: 'DESATIVADO',
          disabledAt: now,
        },
      });
      await recordAudit(tx, session.userId, session.organizationId, {
        action: 'CREATE_CONTRACT_ASSET',
        entityType: 'ContractItem',
        entityId: created.id,
        after: {
          consumerAccountId: account.id,
          productCode: srv.code,
          parentItemId: input.parentItemId ?? null,
          status: created.status,
        },
      });
    }

    await reconcileConsumerAccountCrmService(tx, session, account.id, now);
    return { createdCount: uniqueIds.length };
  });
}
