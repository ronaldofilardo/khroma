'use client';

import type { useStockTrackingState } from '@/app/painel/distribuicao/stock-components/useStockTrackingState';
import { StockKpiStrip } from '@/app/painel/distribuicao/stock-components/StockKpiStrip';
import { StockTrackingFilterBar } from '@/app/painel/distribuicao/stock-components/StockTrackingFilterBar';
import { StockTrackingTable } from '@/app/painel/distribuicao/stock-components/StockTrackingTable';
import type { IntegratorOptionDto } from '../types';

type OptionProduct = {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly description?: string | null;
};

type Props = {
  readonly tracking: ReturnType<typeof useStockTrackingState>;
  readonly products: readonly OptionProduct[];
  readonly integrators: readonly IntegratorOptionDto[];
  readonly onSelectRequestCode: (code: string) => void;
};

export function DistributorStockTrackingTab({
  tracking, products, integrators, onSelectRequestCode,
}: Props) {
  return (
    <div className="flex flex-col gap-4">
      <StockKpiStrip
        kpis={tracking.pageData.kpis}
        activeBucket={tracking.query.bucket}
        scope="DISTRIBUTOR"
        onSelectBucket={(bucket) => tracking.updateQuery({ bucket })}
      />
      <StockTrackingFilterBar
        searchDraft={tracking.searchDraft}
        onSearchChange={tracking.setSearchDraft}
        query={tracking.query}
        scope="DISTRIBUTOR"
        products={products}
        integrators={integrators}
        hasActiveFilters={tracking.hasActiveFilters}
        onUpdateQuery={tracking.updateQuery}
        onClearFilters={tracking.clearFilters}
      />
      <StockTrackingTable
        pageData={tracking.pageData}
        isLoading={tracking.isLoading}
        errorMessage={tracking.errorMessage}
        onSelectSerial={(sn) => { void tracking.openSerialDetail(sn); }}
        onSelectRequestCode={onSelectRequestCode}
        onChangePage={(page) => tracking.updateQuery({ page })}
      />
    </div>
  );
}
