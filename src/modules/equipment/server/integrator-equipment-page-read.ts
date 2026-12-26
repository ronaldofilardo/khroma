import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError } from '@/server/errors';
import type { Session } from '@/server/session';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { stockTrackingQuerySchema, type StockTrackingQueryInput } from '../stock-tracking-schemas';
import { queryHardwareProductsTx, queryIntegratorConsumersTx } from './equipment-custody-read';
import { queryIntegratorInTransitTx } from './equipment-integrator-custody-read';
import { queryIntegratorRequestsTx, queryIntegratorRoutingTx } from './equipment-request-read';
import { queryComodatoWithdrawalsTx } from '@/modules/billing/server/comodato-withdrawal-read-service';
import { queryIntegratorConsolidatedTx } from './integrator-consolidated-repository';
import { executeStockTrackingTx } from './stock-tracking-read';

/**
 * Carrega todos os dados da página /painel/equipamentos em 1 única transação
 * tenant (R-50), validando explicitamente as 4 permissões atômicas (R-09).
 */
export async function loadIntegratorEquipmentPageData(
  session: Session,
  rawQuery: Partial<StockTrackingQueryInput>,
) {
  assertAuthorized(session, 'equipment:receive');
  assertAuthorized(session, 'equipment:request');
  assertAuthorized(session, 'config:read');
  assertAuthorized(session, 'conta:read');
  assertAuthorized(session, 'billing:read');

  if (session.role !== 'INTEGRADOR' && session.role !== 'SUPORTE') {
    throw new ForbiddenError('Acesso restrito ao painel de estoque do integrador.');
  }

  const parsed = stockTrackingQuerySchema.parse(rawQuery);
  const trackingQuery = { ...parsed, distributorId: undefined, integratorId: undefined, locationPrecision: undefined };

  return executeTenantTransaction(session, 'equipment:receive', async (tx) => {
    const [
      initialPage,
      consolidated,
      inTransitItems,
      requests,
      hardwareProducts,
      routingInfo,
      consumerAccounts,
      withdrawalsPayload,
    ] = await Promise.all([
      executeStockTrackingTx(tx, trackingQuery, {
        scopeFilter: { assignedOrgId: session.organizationId },
        includeSupplier: false,
        includeLocation: false,
      }),
      queryIntegratorConsolidatedTx(tx, session.organizationId),
      queryIntegratorInTransitTx(tx, session.organizationId),
      queryIntegratorRequestsTx(tx, session.organizationId),
      queryHardwareProductsTx(tx),
      queryIntegratorRoutingTx(tx, session.organizationId),
      queryIntegratorConsumersTx(tx, session.organizationId),
      queryComodatoWithdrawalsTx(tx, session),
    ]);

    return {
      initialPage,
      consolidated,
      inTransitItems,
      requests,
      hardwareProducts,
      routingInfo,
      consumerAccounts,
      withdrawalsPayload,
    };
  });
}
