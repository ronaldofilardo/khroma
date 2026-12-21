import type { Session } from '@/server/session';
import { listHierarchy } from '@/modules/hierarchy/server/hierarchy-tree-read-service';
import { getGestorPortfolioHealth, type GestorPortfolioHealthDto } from '@/modules/billing/server/gestor-health-read-service';
import { listLeads } from '@/modules/leads/server/lead-read-service';
import { listIntegratorPanel } from '@/modules/contracts/server/integrator-panel-read-service';
import { toPanelDto } from '@/app/painel/consumidores/panel-serialization';
import type { IntegratorOverviewProps } from './integrator-overview';
import type { FuncionarioOverviewProps } from './funcionario-overview';
import type { CoordenadorOverviewProps } from './coordenador-overview';

const OPEN_LEAD_STATUSES = new Set(['NEW', 'UNROUTED', 'ASSIGNED']);

export type PainelOverviewPayload =
  | { readonly kind: 'GESTOR'; readonly health: GestorPortfolioHealthDto }
  | { readonly kind: 'SUPORTE'; readonly hierarchyData: Awaited<ReturnType<typeof listHierarchy>> }
  | { readonly kind: 'COORDENADOR'; readonly summary: CoordenadorOverviewProps }
  | { readonly kind: 'INTEGRADOR'; readonly summary: IntegratorOverviewProps }
  | { readonly kind: 'FUNCIONARIO'; readonly summary: FuncionarioOverviewProps };

function summarizeAccounts(accounts: ReturnType<typeof toPanelDto>['accounts']) {
  let activeAssetsCount = 0;
  let pendingAssetsCount = 0;
  let contractedTotal = 0;
  let activeMonthlyTotal = 0;

  for (const account of accounts) {
    contractedTotal += account.contractedTotal;
    activeMonthlyTotal += account.monthlyTotal;
    for (const asset of account.items) {
      if (asset.replacedByItemId !== null) continue;
      if (asset.status === 'LIGADO') activeAssetsCount += 1;
      else pendingAssetsCount += 1;
    }
  }
  return { activeAssetsCount, pendingAssetsCount, contractedTotal, activeMonthlyTotal };
}

async function loadIntegratorOverview(session: Session): Promise<PainelOverviewPayload> {
  const [rawPanel, leads] = await Promise.all([listIntegratorPanel(session), listLeads(session)]);
  const panel = toPanelDto(rawPanel, new Date());
  const totals = summarizeAccounts(panel.accounts);
  const openLeadsCount = leads.filter((lead) => OPEN_LEAD_STATUSES.has(lead.status)).length;
  return {
    kind: 'INTEGRADOR',
    summary: {
      accountsCount: panel.accounts.length,
      activeAssetsCount: totals.activeAssetsCount,
      contractedTotal: totals.contractedTotal,
      activeMonthlyTotal: totals.activeMonthlyTotal,
      openLeadsCount,
    },
  };
}

async function loadFuncionarioOverview(session: Session): Promise<PainelOverviewPayload> {
  const rawPanel = await listIntegratorPanel(session);
  const panel = toPanelDto(rawPanel, new Date());
  const totals = summarizeAccounts(panel.accounts);
  return {
    kind: 'FUNCIONARIO',
    summary: {
      accountsCount: panel.accounts.length,
      activeAssetsCount: totals.activeAssetsCount,
      pendingAssetsCount: totals.pendingAssetsCount,
    },
  };
}

async function loadCoordenadorOverview(session: Session): Promise<PainelOverviewPayload> {
  const leads = await listLeads(session);
  const openLeads = leads.filter((lead) => OPEN_LEAD_STATUSES.has(lead.status)).length;
  const convertedLeads = leads.filter((lead) => lead.status === 'CONVERTED').length;
  return {
    kind: 'COORDENADOR',
    summary: { totalLeads: leads.length, openLeads, convertedLeads },
  };
}

/** Carrega os dados corretos para a home do perfil respeitando o RBAC estrito. */
export async function loadPainelOverviewData(session: Session): Promise<PainelOverviewPayload> {
  if (session.role === 'INTEGRADOR') return loadIntegratorOverview(session);
  if (session.role === 'FUNCIONARIO') return loadFuncionarioOverview(session);
  if (session.role === 'COORDENADOR') return loadCoordenadorOverview(session);
  if (session.role === 'GESTOR') {
    const health = await getGestorPortfolioHealth(session);
    return { kind: 'GESTOR', health };
  }
  const hierarchyData = await listHierarchy(session);
  return { kind: 'SUPORTE', hierarchyData };
}
