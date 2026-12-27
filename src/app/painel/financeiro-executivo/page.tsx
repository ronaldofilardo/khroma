import { redirect } from 'next/navigation';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { getExecutiveDashboardData } from '@/modules/billing/server/executive-dashboard-service';
import { getCachedSession } from '@/server/authenticate';
import { hasRolePermission } from '@/server/role-permissions';
import { CashVsAccrualChart } from './components/cash-vs-accrual-chart';
import { CfoAttentionBanner } from './components/cfo-attention-banner';
import { ComodatoAgingChart } from './components/comodato-aging-chart';
import { ComodatoWithdrawalsPanel } from './components/comodato-withdrawals-panel';
import { ExecutiveKpiStrip } from './components/executive-kpi-strip';
import { ExecutiveTabsNav, type ExecutiveTab } from './components/executive-tabs-nav';
import { MonthlySimulatorPanel } from './components/monthly-simulator-panel';
import { RevenueSplitBar } from './components/revenue-split-bar';
import { ServicesMarginTable } from './components/services-margin-table';

export const metadata = { title: 'Visão Financeira Executiva — KHROMA CRM' };

const VALID_TABS = new Set<ExecutiveTab>(['resumo', 'comodato', 'simulador']);

function resolvePeriod(period?: string): string {
  return period && /^\d{4}-(0[1-9]|1[0-2])$/.test(period)
    ? period
    : new Date().toISOString().slice(0, 7);
}

function resolveTab(rawTab?: string): ExecutiveTab {
  return rawTab && VALID_TABS.has(rawTab as ExecutiveTab) ? (rawTab as ExecutiveTab) : 'resumo';
}

export default async function ExecutiveFinancialPage({
  searchParams,
}: {
  readonly searchParams?: Promise<{ readonly tab?: string; readonly period?: string }>;
}) {
  let session;
  try {
    session = await getCachedSession();
  } catch {
    redirect('/entrar');
  }
  if (session.role !== 'SUPORTE' || !hasRolePermission(session.role, 'billing:executive:read')) {
    redirect('/painel');
  }

  const params = searchParams ? await searchParams : undefined;
  const activeTab = resolveTab(params?.tab);
  const period = resolvePeriod(params?.period);
  const data = await getExecutiveDashboardData(session, period);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Heading as="h1" variant="h2">Visão Financeira Executiva</Heading>
          <Text tone="secondary" className="mt-1">
            Comodato, serviços recorrentes e projeções de caixa para decisão do SUPORTE.
          </Text>
        </div>
        <span className="rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-card)] px-3 py-1.5 font-mono text-xs tabular-nums text-[var(--text-secondary)]">
          Período {data.period}
        </span>
      </div>

      <ExecutiveTabsNav activeTab={activeTab} period={data.period} />

      {activeTab === 'resumo' ? (
        <div className="flex flex-col gap-4">
          <ExecutiveKpiStrip kpis={data.kpis} />
          <CfoAttentionBanner alerts={data.alerts} />
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <CashVsAccrualChart points={data.cashVsAccrual} />
            <RevenueSplitBar split={data.revenueSplit} operationalFeeNet={data.kpis.operationalFeeNet} />
          </div>
        </div>
      ) : null}

      {activeTab === 'comodato' ? (
        <div className="flex flex-col gap-4">
          <ComodatoAgingChart
            buckets={data.agingBuckets}
            inventoryCounts={data.inventoryCounts}
            openPurchaseOrdersCount={data.kpis.openPurchaseOrdersCount}
          />
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <ComodatoWithdrawalsPanel rows={data.urgentWithdrawals} />
            <ServicesMarginTable rows={data.serviceMargins} />
          </div>
        </div>
      ) : null}

      {activeTab === 'simulador' ? <MonthlySimulatorPanel catalog={data.simulatorCatalog} /> : null}
    </div>
  );
}
