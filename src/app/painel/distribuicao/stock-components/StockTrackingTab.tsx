'use client';

import type { OptionDto } from '../stock-types';
import { StockKpiStrip } from './StockKpiStrip';
import { StockTrackingFilterBar } from './StockTrackingFilterBar';
import { StockTrackingTable } from './StockTrackingTable';
import type { useStockTrackingState } from './useStockTrackingState';

type Props = {
  readonly tracking: ReturnType<typeof useStockTrackingState>;
  readonly products: readonly OptionDto[];
  readonly distributors: readonly OptionDto[];
  readonly batchCodes: readonly string[];
};

export function StockTrackingTab({ tracking, products, distributors, batchCodes }: Props) {
  return (
    <div className="flex flex-col gap-4">
      <StockKpiStrip
        kpis={tracking.pageData.kpis}
        activeBucket={tracking.query.bucket}
        onSelectBucket={(bucket) => tracking.updateQuery({ bucket })}
      />
      <StockTrackingFilterBar
        searchDraft={tracking.searchDraft}
        onSearchChange={tracking.setSearchDraft}
        query={tracking.query}
        products={products}
        distributors={distributors}
        batchCodes={batchCodes}
        hasActiveFilters={tracking.hasActiveFilters}
        onUpdateQuery={tracking.updateQuery}
        onClearFilters={tracking.clearFilters}
      />
      <StockTrackingTable
        pageData={tracking.pageData}
        isLoading={tracking.isLoading}
        errorMessage={tracking.errorMessage}
        onSelectSerial={(sn) => { void tracking.openSerialDetail(sn); }}
        onChangePage={(page) => tracking.updateQuery({ page })}
      />
    </div>
  );
}
