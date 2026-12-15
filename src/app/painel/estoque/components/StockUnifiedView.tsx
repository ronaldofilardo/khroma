'use client';

import { useMemo, useState } from 'react';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { ScopedComodatoRowDto } from '@/modules/billing/server/comodato-admin-types';
import { isBatchOpenForSerials } from '@/modules/equipment/domain/batch-list-query-rules';
import { groupPendingDistributorRequests, isDirectIntegratorRequest } from '@/modules/equipment/domain/distributor-dispatch-rules';
import type { StockTrackingPageDto } from '@/modules/equipment/server/stock-tracking-types';
import type { BatchItemDto, OptionDto, StockInventoryItemDto } from '../types';
import { CreateBatchModal } from './CreateBatchModal';
import { StockKpiStrip } from './StockKpiStrip';
import { StockOperationsDrawer } from './StockOperationsDrawer';
import { StockSerialDrawer } from './StockSerialDrawer';
import { StockTopActionBar, type OperationsDrawerMode } from './StockTopActionBar';
import { StockTrackingFilterBar } from './StockTrackingFilterBar';
import { StockTrackingTable } from './StockTrackingTable';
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
};

export function StockUnifiedView({
  initialPage, batches, availableStock, suppliers, products, distributors, requests, comodatoBoletos = [],
}: Props) {
  const tracking = useStockTrackingState(initialPage);
  const [isCreateBatchOpen, setIsCreateBatchOpen] = useState(false);
  const [operationsMode, setOperationsMode] = useState<OperationsDrawerMode>(null);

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

  return (
    <div className="flex flex-col gap-4">
      {isCreateBatchOpen && (
        <CreateBatchModal
          isOpen={true} suppliers={suppliers} products={products}
          onClose={() => { setIsCreateBatchOpen(false); tracking.refreshNow(); }}
        />
      )}
      <StockTopActionBar
        openBatchesCount={openBatchesCount}
        pendingDispatchCount={distributorPendingCount + pendingRequestsCount}
        isRefreshing={tracking.isLoading} fetchedAtIso={tracking.pageData.fetchedAtIso}
        onOpenCreateBatch={() => setIsCreateBatchOpen(true)}
        onOpenOperations={setOperationsMode} onRefresh={tracking.refreshNow}
      />
      <StockKpiStrip
        kpis={tracking.pageData.kpis} activeBucket={tracking.query.bucket}
        onSelectBucket={(bucket) => tracking.updateQuery({ bucket })}
      />
      <StockTrackingFilterBar
        searchDraft={tracking.searchDraft} onSearchChange={tracking.setSearchDraft}
        query={tracking.query} products={products} distributors={distributors} batchCodes={batchCodes}
        hasActiveFilters={tracking.hasActiveFilters}
        onUpdateQuery={tracking.updateQuery} onClearFilters={tracking.clearFilters}
      />
      <StockTrackingTable
        pageData={tracking.pageData} isLoading={tracking.isLoading} errorMessage={tracking.errorMessage}
        onSelectSerial={(sn) => { void tracking.openSerialDetail(sn); }}
        onChangePage={(page) => tracking.updateQuery({ page })}
      />
      <StockSerialDrawer
        state={tracking.detailState}
        onClose={tracking.closeSerialDetail}
        onSelectSerial={(sn) => { void tracking.openSerialDetail(sn); }}
      />
      <StockOperationsDrawer
        mode={operationsMode} batches={batches} availableStock={availableStock}
        products={products} distributors={distributors} requests={requests}
        supportTabRequests={supportTabRequests} comodatoBoletos={comodatoBoletos}
        onOpenCreateBatch={() => setIsCreateBatchOpen(true)}
        onClose={() => { setOperationsMode(null); tracking.refreshNow(); }}
      />
    </div>
  );
}
