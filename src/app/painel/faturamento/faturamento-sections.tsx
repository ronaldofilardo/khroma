import { FeeLedgerCard } from '@/app/painel/faturamento/fee-ledger-card';
import { ReportsTable } from '@/app/painel/faturamento/reports-table';
import { IntegratorHealthTable } from '@/app/painel/faturamento/integrator-health-table';
import { HealthSummaryCards } from './health-summary-cards';
import { HierarchicalChargesTable } from './hierarchical-charges-table';
import { DistributionSplitPanel } from './distribution-split-panel';
import { FaturamentoFilterBar } from './faturamento-filter-bar';
import { ComodatoBoletosTable } from './comodato-boletos-table';
import { FaturamentoTabsNav, type FaturamentoTab } from './faturamento-tabs-nav';
import { IntegratorCardsFilterBar } from './integrator-cards-filter-bar';
import { IntegratorBillingCards } from './integrator-billing-cards';
import { ActivationQueueSection } from './activation-queue-section';
import { ClosingHubSection, type ClosingSubtab } from './closing-hub-section';
import type { listFaturamentoPanel } from '@/modules/billing/server/faturamento-panel-read-service';
import type { ScopedComodatoRowDto } from '@/modules/billing/server/comodato-admin-read';
import type { IntegratorBillingCardDto } from '@/modules/billing/server/faturamento-integrator-cards-service';
import type { ClosingBatchPreview } from '@/modules/billing/server/closing-batch-preview-service';
import type { OpenDisputeRow } from '@/modules/billing/server/closing-dispute-read-service';

type FaturamentoPanelData = Awaited<ReturnType<typeof listFaturamentoPanel>>;

export type SuporteHubData = {
  readonly tab: FaturamentoTab;
  readonly subtab: ClosingSubtab;
  readonly period: string;
  readonly cards: readonly IntegratorBillingCardDto[];
  readonly managers: readonly { readonly id: string; readonly name: string }[];
  readonly preview: ClosingBatchPreview;
  readonly disputes: readonly OpenDisputeRow[];
  readonly search?: string;
  readonly managerId?: string;
  readonly settlementDay?: string;
  readonly cardStatus?: string;
};

export function FaturamentoSections({
  data,
  comodatoBoletos,
  suporteHub,
  currentPeriod,
  currentStatus,
  currentIntegratorId,
  currentConsumerQuery,
}: {
  readonly data: FaturamentoPanelData;
  readonly comodatoBoletos: readonly ScopedComodatoRowDto[];
  readonly suporteHub: SuporteHubData | null;
  readonly currentPeriod?: string;
  readonly currentStatus?: string;
  readonly currentIntegratorId?: string;
  readonly currentConsumerQuery?: string;
}) {
  const integratorsList = Object.entries(data.orgNames).map(([id, name]) => ({ id, name }));
  const isGestor = data.scope === 'GESTOR';

  if (suporteHub === null) {
    return (
      <>
        <FaturamentoFilterBar scope={data.scope} integrators={integratorsList} currentPeriod={currentPeriod} currentStatus={currentStatus} currentIntegratorId={currentIntegratorId} currentConsumerQuery={currentConsumerQuery} />
        <HealthSummaryCards summary={data.summary} />
        {isGestor && <IntegratorHealthTable hierarchy={data.hierarchy} />}
        {isGestor && <ComodatoBoletosTable rows={comodatoBoletos} />}
        <HierarchicalChargesTable hierarchy={data.hierarchy} />
        {(data.reports.length > 0 || isGestor) && <ReportsTable reports={data.reports} orgNames={data.orgNames} scope={data.scope} />}
        {data.feeEntries.length > 0 && <FeeLedgerCard entries={data.feeEntries} />}
        <DistributionSplitPanel scope={data.scope} distribution={data.distribution} />
      </>
    );
  }

  const pendingActivations = suporteHub.cards.reduce((sum, card) => sum + card.awaitingBoletoCount + card.awaitingConfirmationCount, 0);
  const readyReports = data.reports.filter((rep) => rep.status === 'GERADO').length;

  return (
    <>
      <FaturamentoTabsNav activeTab={suporteHub.tab} period={currentPeriod} pendingActivations={pendingActivations} openDisputes={suporteHub.disputes.length} readyReports={readyReports} />
      {suporteHub.tab === 'visao-geral' && (
        <>
          <HealthSummaryCards summary={data.summary} />
          <IntegratorCardsFilterBar managers={suporteHub.managers} currentPeriod={suporteHub.period} currentSearch={suporteHub.search} currentManagerId={suporteHub.managerId} currentSettlementDay={suporteHub.settlementDay} currentCardStatus={suporteHub.cardStatus} />
          <IntegratorBillingCards cards={suporteHub.cards} period={suporteHub.period} />
        </>
      )}
      {suporteHub.tab === 'ativacoes' && (
        <>
          <ActivationQueueSection hierarchy={data.hierarchy} />
          <ComodatoBoletosTable rows={comodatoBoletos} />
        </>
      )}
      {suporteHub.tab === 'fechamento' && (
        <ClosingHubSection subtab={suporteHub.subtab} period={suporteHub.period} integrators={integratorsList} preview={suporteHub.preview} reports={data.reports} orgNames={data.orgNames} disputes={suporteHub.disputes} />
      )}
      {suporteHub.tab === 'carteira' && (
        <>
          <FaturamentoFilterBar scope={data.scope} integrators={integratorsList} currentPeriod={currentPeriod} currentStatus={currentStatus} currentIntegratorId={currentIntegratorId} currentConsumerQuery={currentConsumerQuery} />
          <IntegratorHealthTable hierarchy={data.hierarchy} />
          <HierarchicalChargesTable hierarchy={data.hierarchy} />
          {data.feeEntries.length > 0 && <FeeLedgerCard entries={data.feeEntries} />}
          <DistributionSplitPanel scope={data.scope} distribution={data.distribution} />
        </>
      )}
    </>
  );
}
