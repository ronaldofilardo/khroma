'use client';

import { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { isDirectIntegratorRequest } from '@/modules/equipment/domain/distributor-dispatch-rules';
import type { StockTrackingPageDto } from '@/modules/equipment/server/stock-tracking-types';
import type { DemandTabPayloadDto } from '@/modules/equipment/server/demand-consolidation-types';
import type { BatchItemDto, OptionDto } from '../stock-types';
import { StockTabPanel } from './StockTabPanel';
import { StockTopActionBar } from './StockTopActionBar';
import { StockWorkspaceTabs } from './StockWorkspaceTabs';
import { useLazySuporteTabs, type SuporteDispatchPayload } from './useLazySuporteTabs';
import { useStockTrackingState } from './useStockTrackingState';

const CreateBatchModal = dynamic(() => import('./CreateBatchModal').then((mod) => mod.CreateBatchModal), { ssr: false });
const StockSerialDrawer = dynamic(() => import('./StockSerialDrawer').then((mod) => mod.StockSerialDrawer), { ssr: false });

type Props = {
  readonly initialPage: StockTrackingPageDto;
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
  initialPage, batchCodes, initialBatches = null, initialDispatch = null, initialDemand = null,
  suppliers, products, distributors, initialTab,
}: Props) {
  const tracking = useStockTrackingState(initialPage);
  const [isCreateBatchOpen, setIsCreateBatchOpen] = useState(false);
  const tabs = useLazySuporteTabs({ initialTab, initialBatches, initialDispatch, initialDemand });

  const supportTabRequests = useMemo(
    () => (tabs.dispatch?.requests ?? []).filter((req) => isDirectIntegratorRequest(req) || req.status !== 'PENDENTE' || req.isKit),
    [tabs.dispatch],
  );

  const handleRefresh = () => {
    tracking.refreshNow();
    tabs.reloadActiveTab();
  };

  return (
    <div className="flex flex-col gap-4">
      {isCreateBatchOpen && (
        <CreateBatchModal
          isOpen={true} suppliers={suppliers} products={products}
          onClose={() => { setIsCreateBatchOpen(false); handleRefresh(); }}
        />
      )}
      <StockTopActionBar
        isRefreshing={tracking.isLoading || tabs.isLoadingTab} fetchedAtIso={tracking.pageData.fetchedAtIso}
        onOpenCreateBatch={() => setIsCreateBatchOpen(true)} onRefresh={handleRefresh}
      />
      <StockWorkspaceTabs activeTab={tabs.activeTab} onSelectTab={tabs.selectTab} />
      {tabs.tabError && (
        <div role="alert" className="rounded border border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] p-3 text-xs text-[var(--status-danger-text)]">
          {tabs.tabError}
        </div>
      )}
      <div id={`stock-panel-${tabs.activeTab}`} role="tabpanel" aria-labelledby={`stock-tab-${tabs.activeTab}`}>
        <StockTabPanel
          activeTab={tabs.activeTab} isLoadingTab={tabs.isLoadingTab} tracking={tracking}
          products={products} distributors={distributors} batchCodes={batchCodes}
          batches={tabs.batches} dispatch={tabs.dispatch} demand={tabs.demand}
          supportTabRequests={supportTabRequests}
          onReloadDemand={tabs.reloadActiveTab}
          onStockMutated={tabs.invalidateAfterMutation}
          onOpenDemandTab={() => tabs.selectTab('demand')}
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
