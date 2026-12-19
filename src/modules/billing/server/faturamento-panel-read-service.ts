import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError } from '@/server/errors';
import { executeTenantTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import { computeHealthSummaryFromGroups } from '@/modules/billing/domain/faturamento-aggregate-rules';
import {
  assembleHierarchy,
  toPaidCountMap,
} from '@/modules/billing/server/faturamento-hierarchy-builder';
import { resolveAllowedIntegratorIds } from '@/modules/billing/server/faturamento-panel-scope';
import { getFaturamentoDistribution } from '@/modules/billing/server/faturamento-distribution-service';
import { queryFaturamentoPanelData } from '@/modules/billing/server/faturamento-panel-repository';
import type { FaturamentoFilters } from '@/modules/billing/domain/faturamento-types';
import type { Session } from '@/server/session';

export async function queryFaturamentoPanelTx(
  tx: TenantTransaction,
  session: Session,
  filters: FaturamentoFilters = {},
) {
  const allowedIds = await resolveAllowedIntegratorIds(tx, session, filters);
  const panelData = await queryFaturamentoPanelData(tx, session, allowedIds, filters);
  const isSuporte = session.role === 'SUPORTE';

  const summary = computeHealthSummaryFromGroups({
    chargeGroups: panelData.chargeGroups,
    serviceGroups: panelData.serviceGroups,
  });
  const hierarchy = assembleHierarchy(
    panelData.organizations,
    panelData.rawCharges,
    isSuporte,
    toPaidCountMap(panelData.paidCountRows),
  );
  const orgNames = Object.fromEntries(panelData.organizations.map((org) => [org.id, org.name]));
  const distribution = await getFaturamentoDistribution(
    tx,
    session,
    panelData.reports,
    panelData.rawCharges,
    filters.period,
  );

  return {
    summary,
    hierarchy,
    reports: panelData.reports,
    feeEntries: panelData.feeEntries,
    orgNames,
    distribution,
    scope: session.scope,
    pagination: panelData.pagination,
  };
}

export async function listFaturamentoPanel(session: Session, filters: FaturamentoFilters = {}) {
  assertAuthorized(session, 'billing:read');
  if (!['SUPORTE', 'GESTOR', 'INTEGRADOR'].includes(session.scope)) {
    throw new ForbiddenError('Acesso restrito ao painel de faturamento.');
  }

  return executeTenantTransaction(session, 'billing:read', (tx) =>
    queryFaturamentoPanelTx(tx, session, filters),
  );
}
