import { FeeLedgerCard } from '@/app/painel/faturamento/fee-ledger-card';
import { ReportsTable } from '@/app/painel/faturamento/reports-table';
import { ClosingBatchControls } from '@/app/painel/faturamento/closing-batch-controls';
import { IntegratorHealthTable } from '@/app/painel/faturamento/integrator-health-table';
import { HealthSummaryCards } from './health-summary-cards';
import { HierarchicalChargesTable } from './hierarchical-charges-table';
import { DistributionSplitPanel } from './distribution-split-panel';
import { FaturamentoFilterBar } from './faturamento-filter-bar';
import { ComodatoBoletosTable } from './comodato-boletos-table';
import type { listFaturamentoPanel } from '@/modules/billing/server/faturamento-panel-read-service';
import type { ScopedComodatoRowDto } from '@/modules/billing/server/comodato-admin-read';

type FaturamentoPanelData = Awaited<ReturnType<typeof listFaturamentoPanel>>;

export function FaturamentoSections({
  data,
  comodatoBoletos,
  currentPeriod,
  currentStatus,
  currentIntegratorId,
  currentConsumerQuery,
}: {
  readonly data: FaturamentoPanelData;
  readonly comodatoBoletos: readonly ScopedComodatoRowDto[];
  readonly currentPeriod?: string;
  readonly currentStatus?: string;
  readonly currentIntegratorId?: string;
  readonly currentConsumerQuery?: string;
}) {
  const integratorsList = Object.entries(data.orgNames).map(([id, name]) => ({ id, name }));
  const isSupervisor = data.scope === 'SUPORTE' || data.scope === 'GESTOR';
  const showReports = data.reports.length > 0 || isSupervisor;

  return (
    <>
      <FaturamentoFilterBar
        scope={data.scope}
        integrators={integratorsList}
        currentPeriod={currentPeriod}
        currentStatus={currentStatus}
        currentIntegratorId={currentIntegratorId}
        currentConsumerQuery={currentConsumerQuery}
      />
      <HealthSummaryCards summary={data.summary} />
      {data.scope === 'SUPORTE' && <ClosingBatchControls />}
      {isSupervisor && <IntegratorHealthTable hierarchy={data.hierarchy} />}
      {data.scope === 'GESTOR' && <ComodatoBoletosTable rows={comodatoBoletos} />}
      <HierarchicalChargesTable hierarchy={data.hierarchy} />
      {showReports && (
        <ReportsTable reports={data.reports} orgNames={data.orgNames} scope={data.scope} />
      )}
      {data.feeEntries.length > 0 && <FeeLedgerCard entries={data.feeEntries} />}
      <DistributionSplitPanel scope={data.scope} distribution={data.distribution} />
    </>
  );
}
