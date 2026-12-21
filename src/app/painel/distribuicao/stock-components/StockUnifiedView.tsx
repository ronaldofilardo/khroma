'use client';

import { useEffect, useMemo, useState } from 'react';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { ScopedComodatoRowDto } from '@/modules/billing/server/comodato-admin-types';
import { isBatchOpenForSerials } from '@/modules/equipment/domain/batch-list-query-rules';
import { groupPendingDistributorRequests, isDirectIntegratorRequest } from '@/modules/equipment/domain/distributor-dispatch-rules';
import type { StockTrackingPageDto } from '@/modules/equipment/server/stock-tracking-types';
import type { BatchItemDto, OptionDto, StockInventoryItemDto } from '../stock-types';
import { BatchesListCard } from './BatchesListCard';
import { CreateBatchModal } from './CreateBatchModal';
import { DispatchToDistributorCard } from './DispatchToDistributorCard';
import { StockSerialDrawer } from './StockSerialDrawer';
import { StockTopActionBar } from './StockTopActionBar';
import { StockTrackingTab } from './StockTrackingTab';
import { StockWorkspaceTabs, type StockWorkspaceTab } from './StockWorkspaceTabs';
import { SuporteRequestsCard } from './SuporteRequestsCard';
import { useStockTrackingState } from './useStockTrackingState';

type Props = {
  readonly initialPage: StockTrackingPageDto;
  readonly batches: readonly BatchItemDto[];
  readonly availableStock: readonly StockInventoryItemDto[];
  readonly suppliers: readonly OptionDto[];
  readonly products: readonly OptionDto[];
  readonly distributors: readonly OptionDto[];
  readonly requests: readonly EquipmentRequestDto[];
  readonly comodatoBoletos?: readonly ScopedComodatoRowDto[];
  readonly initialTab?: string;
};

function resolveInitialStockTab(initialTab: string | undefined, hasPending: boolean): StockWorkspaceTab {
  if (initialTab === 'dispatch' || initialTab === 'batches' || initialTab === 'stock') return initialTab;
  return hasPending ? 'dispatch' : 'stock';
}

export function StockUnifiedView({
  initialPage, batches, availableStock, suppliers, products, distributors, requests, comodatoBoletos = [], initialTab,
}: Props) {
  const tracking = useStockTrackingState(initialPage);
  const [isCreateBatchOpen, setIsCreateBatchOpen] = useState(false);

  const openBatchesCount = useMemo(() => batches.filter(isBatchOpenForSerials).length, [batches]);
  const batchCodes = useMemo(() => batches.map((batch) => batch.code).sort(), [batches]);
  const distributorPendingCount = useMemo(
    () => groupPendingDistributorRequests(requests, availableStock).reduce((sum, grp) => sum + grp.orders.length, 0),
    [requests, availableStock],
  );
  const supportTabRequests = useMemo(
    () => requests.filter((req) => isDirectIntegratorRequest(req) || req.status !== 'PENDENTE' || req.isKit),
    [requests],
  );
  const pendingRequestsCount = useMemo(
    () => supportTabRequests.filter((req) => req.status === 'PENDENTE').length,
    [supportTabRequests],
  );
  const [activeTab, setActiveTab] = useState<StockWorkspaceTab>(
    () => resolveInitialStockTab(initialTab, distributorPendingCount + pendingRequestsCount > 0),
  );
  useEffect(() => {
    if (initialTab === 'dispatch' || initialTab === 'batches' || initialTab === 'stock') setActiveTab(initialTab);
  }, [initialTab]);

  return (
    <div className="flex flex-col gap-4">
      {isCreateBatchOpen && (
        <CreateBatchModal
          isOpen={true} suppliers={suppliers} products={products}
          onClose={() => { setIsCreateBatchOpen(false); tracking.refreshNow(); }}
        />
      )}
      <StockTopActionBar
        isRefreshing={tracking.isLoading} fetchedAtIso={tracking.pageData.fetchedAtIso}
        onOpenCreateBatch={() => setIsCreateBatchOpen(true)} onRefresh={tracking.refreshNow}
      />
      <StockWorkspaceTabs
        activeTab={activeTab} stockTotalCount={tracking.pageData.kpis.total}
        openBatchesCount={openBatchesCount} pendingDispatchCount={distributorPendingCount + pendingRequestsCount}
        onSelectTab={setActiveTab}
      />
      <div id={`stock-panel-${activeTab}`} role="tabpanel" aria-labelledby={`stock-tab-${activeTab}`}>
        {activeTab === 'stock' && (
          <StockTrackingTab tracking={tracking} products={products} distributors={distributors} batchCodes={batchCodes} />
        )}
        {activeTab === 'batches' && (
          <BatchesListCard batches={batches} products={products} onOpenCreateModal={() => setIsCreateBatchOpen(true)} />
        )}
        {activeTab === 'dispatch' && (
          <div className="flex flex-col gap-6">
            <DispatchToDistributorCard inventory={availableStock} distributors={distributors} requests={requests} comodatoBoletos={comodatoBoletos} />
            <SuporteRequestsCard requests={supportTabRequests} inventory={availableStock} />
          </div>
        )}
      </div>
      <StockSerialDrawer
        state={tracking.detailState}
        onClose={tracking.closeSerialDetail}
        onSelectSerial={(sn) => { void tracking.openSerialDetail(sn); }}
      />
    </div>
  );
}
