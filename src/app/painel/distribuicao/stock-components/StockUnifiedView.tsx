'use client';

import { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { isDirectIntegratorRequest } from '@/modules/equipment/domain/distributor-dispatch-rules';
import type { StockTrackingPageDto } from '@/modules/equipment/server/stock-tracking-types';
import type { ConsolidatedOverviewPayloadDto } from '@/modules/equipment/server/consolidated-overview-types';
import type { DemandTabPayloadDto } from '@/modules/equipment/server/demand-consolidation-types';
import type { BatchItemDto, OptionDto } from '../stock-types';
import { StockTabPanel } from './StockTabPanel';
import { StockTopActionBar } from './StockTopActionBar';
import { StockWorkspaceTabs, type StockWorkspaceTab } from './StockWorkspaceTabs';
import { useConsolidatedTab } from './useConsolidatedTab';
import { useLazySuporteTabs, type SuporteDispatchPayload } from './useLazySuporteTabs';
import { useStockTrackingState } from './useStockTrackingState';

const CreateBatchModal = dynamic(() => import('./CreateBatchModal').then((mod) => mod.CreateBatchModal), { ssr: false });
const StockSerialDrawer = dynamic(() => import('./StockSerialDrawer').then((mod) => mod.StockSerialDrawer), { ssr: false });

type Props = {
  readonly initialPage: StockTrackingPageDto;
  readonly initialConsolidated?: ConsolidatedOverviewPayloadDto | null;
  readonly batchCodes: readonly string[];
  readonly initialBatches?: readonly BatchItemDto[] | null;
  readonly initialDispatch?: SuporteDispatchPayload | null;
  readonly initialDemand?: DemandTabPayloadDto | null;
  readonly suppliers: readonly OptionDto[];
  readonly products: readonly OptionDto[];
  readonly distributors: readonly OptionDto[];
  readonly initialTab?: string;
};

export function StockUnifiedView({
  initialPage, initialConsolidated = null, batchCodes, initialBatches = null, initialDispatch = null, initialDemand = null,
  suppliers, products, distributors, initialTab,
}: Props) {
  const tracking = useStockTrackingState(initialPage);
  const [isCreateBatchOpen, setIsCreateBatchOpen] = useState(false);
  const tabs = useLazySuporteTabs({ initialTab, initialBatches, initialDispatch, initialDemand });
  const overview = useConsolidatedTab(initialConsolidated);

  const supportTabRequests = useMemo(
    () => (tabs.dispatch?.requests ?? []).filter((req) => isDirectIntegratorRequest(req) || req.status !== 'PENDENTE' || req.isKit),
    [tabs.dispatch],
  );

  const selectWorkspaceTab = (nextTab: StockWorkspaceTab) => {
    tabs.selectTab(nextTab);
    if (nextTab === 'consolidated') void overview.loadConsolidated();
  };

  const handleRefresh = () => {
    tracking.refreshNow();
    tabs.reloadActiveTab();
    if (tabs.activeTab === 'consolidated') void overview.loadConsolidated();
    else overview.invalidateConsolidated();
  };

  const isBusy = tracking.isLoading || tabs.isLoadingTab || overview.isLoadingConsolidated;
  const activeError = tabs.activeTab === 'consolidated' ? overview.consolidatedError : tabs.tabError;

  return (
    <div className="flex flex-col gap-4">
      {isCreateBatchOpen && (
        <CreateBatchModal
          isOpen={true} suppliers={suppliers} products={products}
          onClose={() => { setIsCreateBatchOpen(false); handleRefresh(); }}
        />
      )}
      <StockTopActionBar
        isRefreshing={isBusy} fetchedAtIso={tracking.pageData.fetchedAtIso}
        onOpenCreateBatch={() => setIsCreateBatchOpen(true)} onRefresh={handleRefresh}
      />
      <StockWorkspaceTabs activeTab={tabs.activeTab} onSelectTab={selectWorkspaceTab} />
      {activeError && (
        <div role="alert" className="rounded border border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] p-3 text-xs text-[var(--status-danger-text)]">
          {activeError}
        </div>
      )}
      <div id={`stock-panel-${tabs.activeTab}`} role="tabpanel" aria-labelledby={`stock-tab-${tabs.activeTab}`}>
        <StockTabPanel
          activeTab={tabs.activeTab} isLoadingTab={tabs.isLoadingTab || overview.isLoadingConsolidated}
          consolidated={overview.consolidated} tracking={tracking}
          products={products} distributors={distributors} batchCodes={batchCodes}
          batches={tabs.batches} dispatch={tabs.dispatch} demand={tabs.demand}
          supportTabRequests={supportTabRequests}
          onReloadDemand={tabs.reloadActiveTab}
          onStockMutated={() => { tabs.invalidateAfterMutation(); overview.invalidateConsolidated(); }}
          onOpenDemandTab={() => selectWorkspaceTab('demand')}
          onOpenDispatchTab={() => selectWorkspaceTab('dispatch')}
          onOpenStockTab={() => selectWorkspaceTab('stock')}
          onOpenCreateModal={() => setIsCreateBatchOpen(true)}
        />
      </div>
      <StockSerialDrawer
        state={tracking.detailState}
        onClose={tracking.closeSerialDetail}
        onSelectSerial={(sn) => { void tracking.openSerialDetail(sn); }}
      />
    </div>
  );
}
