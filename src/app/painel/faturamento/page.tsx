import { redirect } from 'next/navigation';
import { authenticateRequest } from '@/server/authenticate';
import { listFaturamentoPanel } from '@/modules/billing/server/faturamento-panel-read-service';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { FeeLedgerCard } from '@/app/painel/faturamento/fee-ledger-card';
import { ReportsTable } from '@/app/painel/faturamento/reports-table';
import { HealthSummaryCards } from './health-summary-cards';
import { HierarchicalChargesTable } from './hierarchical-charges-table';
import { DistributionSplitPanel } from './distribution-split-panel';
import { FaturamentoFilterBar } from './faturamento-filter-bar';
import type { ChargeStatus } from '@prisma/client';

export const metadata = { title: 'Central de Faturamento & Saúde — KHROMA CRM' };

type PageProps = {
  readonly searchParams?: Promise<{
    readonly period?: string;
    readonly status?: string;
    readonly integratorId?: string;
    readonly consumerQuery?: string;
  }>;
};

export default async function FaturamentoPage({ searchParams }: PageProps) {
  let session;
  try {
    session = await authenticateRequest();
  } catch {
    redirect('/entrar');
  }

  if (!['SUPORTE', 'GESTOR', 'INTEGRADOR'].includes(session.scope)) {
    redirect('/painel');
  }

  const params = searchParams ? await searchParams : undefined;
  const period = typeof params?.period === 'string' ? params.period : undefined;
  const statusParam = typeof params?.status === 'string' ? params.status : undefined;
  const chargeStatus = statusParam ? ([statusParam] as ChargeStatus[]) : undefined;
  const integratorId = typeof params?.integratorId === 'string' ? params.integratorId : undefined;
  const consumerQuery = typeof params?.consumerQuery === 'string' ? params.consumerQuery : undefined;

  const data = await listFaturamentoPanel(session, {
    period,
    chargeStatus,
    integratorId,
    consumerQuery,
  });

  const integratorsList = Object.entries(data.orgNames).map(([id, name]) => ({ id, name }));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Heading as="h1" variant="h2">
          Central de Faturamento & Saúde Financeira
        </Heading>
        <Text tone="secondary" className="mt-1">
          Visão unificada de ativações, cobranças e repasses por gestor, integrador e consumidor.
        </Text>
      </div>

      <FaturamentoFilterBar
        scope={data.scope}
        integrators={integratorsList}
        currentPeriod={period}
        currentStatus={statusParam}
        currentIntegratorId={integratorId}
        currentConsumerQuery={consumerQuery}
      />

      <HealthSummaryCards summary={data.summary} />

      <HierarchicalChargesTable hierarchy={data.hierarchy} />

      {data.reports.length > 0 && (
        <ReportsTable reports={data.reports} orgNames={data.orgNames} />
      )}

      {data.feeEntries.length > 0 && <FeeLedgerCard entries={data.feeEntries} />}

      <DistributionSplitPanel scope={data.scope} distribution={data.distribution} />
    </div>
  );
}
