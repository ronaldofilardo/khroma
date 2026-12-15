import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { addAccountServicesInputSchema } from '@/modules/contracts/contract-item-schemas';
import { assertIntegratorScope } from './integrator-scope-guard';
import {
  CRM_APP_SERVICE_CODE,
  lockConsumerAccount,
  reconcileConsumerAccountCrmService,
} from './consumer-crm-service';
import { resolveServiceTargetLink, resolveTargetParents } from './contract-item-add-services-helper';
import { assertServicesHaveCurrentPrice } from './contract-service-price-guard';

/**
 * Adiciona um ou mais serviços Khroma a um ou mais equipamentos da conta (ou avulso),
 * pulando duplicatas quando o equipamento já possuir o serviço.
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
  const targets = resolveTargetParents(input.parentItemId, input.parentItemIds);

  return executeTenantTransaction(session, 'conta:manage', async (tx) => {
    const account = await tx.consumerAccount.findFirst({
      where: { id: input.consumerAccountId, organizationId: session.organizationId, deletedAt: null },
      select: { id: true },
    });
    if (account === null) throw new NotFoundError('Conta de consumidor não encontrada.');
    await lockConsumerAccount(tx, account.id);

    const services = await tx.product.findMany({
      where: {
        id: { in: uniqueIds },
        deletedAt: null,
        active: true,
        isHardware: false,
        code: { not: CRM_APP_SERVICE_CODE },
      },
      select: {
        id: true, code: true, name: true, isHardware: true,
        licensePrices: { orderBy: { validFrom: 'desc' }, select: { amount: true, validFrom: true, validTo: true } },
      },
    });
    if (services.length !== uniqueIds.length) {
      throw new ValidationError('Um ou mais serviços selecionados são inválidos ou inativos.', {
        serviceIds: ['Selecione apenas serviços ativos do catálogo Khroma.'],
      });
    }

    const now = new Date();
    assertServicesHaveCurrentPrice(services, now);
    const serviceById = new Map(services.map((srv) => [srv.id, srv]));
    let createdCount = 0;
    let skippedCount = 0;

    for (const targetParentId of targets) {
      for (const serviceId of uniqueIds) {
        const srv = serviceById.get(serviceId)!;
        const resolution = await resolveServiceTargetLink(tx, account.id, targetParentId, srv);
        if (resolution.action === 'SKIP') {
          skippedCount += 1;
          continue;
        }
        const created = await tx.contractItem.create({
          data: {
            organizationId: session.organizationId,
            consumerAccountId: account.id,
            productId: srv.id,
            equipmentKitId: resolution.equipmentKitId,
            parentItemId: resolution.parentItemId,
            description: srv.name.slice(0, 200),
            status: 'DESLIGADO',
            activationStatus: 'DESATIVADO',
            disabledAt: now,
          },
        });
        createdCount += 1;
        await recordAudit(tx, session.userId, session.organizationId, {
          action: 'CREATE_CONTRACT_ASSET',
          entityType: 'ContractItem',
          entityId: created.id,
          after: {
            consumerAccountId: account.id,
            productCode: srv.code,
            parentItemId: resolution.parentItemId,
            status: created.status,
          },
        });
      }
    }

    if (createdCount === 0) {
      throw new ValidationError(
        'Todos os serviços selecionados já estão vinculados aos equipamentos escolhidos.',
        { serviceIds: ['Serviço(s) já vinculado(s) aos equipamentos selecionados.'] },
      );
    }

    await reconcileConsumerAccountCrmService(tx, session, account.id, now);
    return { createdCount, skippedCount };
  });
}
