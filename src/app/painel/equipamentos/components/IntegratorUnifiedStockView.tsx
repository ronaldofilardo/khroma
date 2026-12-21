'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { StockKpiBucket } from '@/modules/equipment/domain/stock-tracking-stage-types';
import {
  getIntegratorStockSerialDetailAction, listIntegratorStockTrackingAction,
} from '@/modules/equipment/server/integrator-stock-tracking-action';
import type { StockTrackingPageDto } from '@/modules/equipment/server/stock-tracking-types';
import { StockKpiStrip } from '@/app/painel/distribuicao/stock-components/StockKpiStrip';
import { StockTrackingFilterBar } from '@/app/painel/distribuicao/stock-components/StockTrackingFilterBar';
import { StockTrackingTable } from '@/app/painel/distribuicao/stock-components/StockTrackingTable';
import { useStockTrackingState } from '@/app/painel/distribuicao/stock-components/useStockTrackingState';
import type { EquipmentItemDto, EquipmentRequestDto } from '../types';
import { IntegratorOpenRequestsPanel } from './IntegratorOpenRequestsPanel';
import { IntegratorSerialLinkFooter } from './IntegratorSerialLinkFooter';
import { IntegratorStockActionBar } from './IntegratorStockActionBar';
import { IntegratorStockOverlays } from './IntegratorStockOverlays';

type OptionProduct = { readonly id: string; readonly code: string; readonly name: string };
type OptionConsumer = { readonly id: string; readonly name: string };
type ViewProps = {
  readonly initialPage: StockTrackingPageDto; readonly inTransitItems: readonly EquipmentItemDto[];
  readonly requests: readonly EquipmentRequestDto[]; readonly hardwareProducts: readonly OptionProduct[];
  readonly routingInfo: { readonly destination: string; readonly targetName: string };
  readonly consumerAccounts?: readonly OptionConsumer[]; readonly initialBucket?: StockKpiBucket;
  readonly initialRequestCode?: string | null; readonly initialRequestsOpen?: boolean;
};

export function IntegratorUnifiedStockView({
  initialPage, inTransitItems, requests, hardwareProducts, routingInfo,
  consumerAccounts = [], initialBucket = 'ALL', initialRequestCode = null, initialRequestsOpen = false,
}: ViewProps) {
  const router = useRouter();
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [isReceiptDrawerOpen, setIsReceiptDrawerOpen] = useState(false);
  const [highlightedRequestCode, setHighlightedRequestCode] = useState<string | null>(initialRequestCode);

  const tracking = useStockTrackingState(initialPage, {
    listAction: listIntegratorStockTrackingAction,
    detailAction: getIntegratorStockSerialDetailAction,
    initialSearch: initialRequestCode ?? '',
    initialBucket,
  });

  const { refreshNow } = tracking;
  const refreshAll = useCallback(() => {
    refreshNow();
    router.refresh();
  }, [refreshNow, router]);

  const filterByRequestCode = (code: string) => {
    setHighlightedRequestCode(code);
    tracking.setSearchDraft(code);
    tracking.updateQuery({ search: code, bucket: 'ALL' });
  };

  return (
    <div className="flex flex-col gap-4">
      <IntegratorStockActionBar
        inTransitCount={inTransitItems.length} isRefreshing={tracking.isLoading}
        onOpenRequestModal={() => setIsRequestModalOpen(true)}
        onOpenReceiptDrawer={() => setIsReceiptDrawerOpen(true)} onRefresh={refreshAll}
      />

      <StockKpiStrip
        kpis={tracking.pageData.kpis} activeBucket={tracking.query.bucket} scope="INTEGRATOR"
        onSelectBucket={(bucket) => tracking.updateQuery({ bucket })}
      />
      <IntegratorOpenRequestsPanel
        requests={requests} routingInfo={routingInfo} initialOpen={initialRequestsOpen}
        highlightedRequestCode={highlightedRequestCode}
        onFilterByRequestCode={filterByRequestCode}
        onOpenRequestModal={() => setIsRequestModalOpen(true)}
      />
      <StockTrackingFilterBar
        searchDraft={tracking.searchDraft} onSearchChange={tracking.setSearchDraft}
        query={tracking.query} scope="INTEGRATOR" products={hardwareProducts}
        hasActiveFilters={tracking.hasActiveFilters}
        onUpdateQuery={tracking.updateQuery} onClearFilters={tracking.clearFilters}
      />
      <StockTrackingTable
        pageData={tracking.pageData} isLoading={tracking.isLoading} errorMessage={tracking.errorMessage}
        onSelectSerial={(sn) => { void tracking.openSerialDetail(sn); }}
        onSelectRequestCode={filterByRequestCode}
        onChangePage={(page) => tracking.updateQuery({ page })}
      />
      <IntegratorStockOverlays
        detailState={tracking.detailState} isReceiptDrawerOpen={isReceiptDrawerOpen}
        isRequestModalOpen={isRequestModalOpen} inTransitItems={inTransitItems}
        hardwareProducts={hardwareProducts} consumerAccounts={consumerAccounts} routingInfo={routingInfo}
        onCloseDetail={tracking.closeSerialDetail}
        onSelectSerial={(sn) => { void tracking.openSerialDetail(sn); }}
        onCloseReceiptDrawer={() => setIsReceiptDrawerOpen(false)}
        onCloseRequestModal={() => setIsRequestModalOpen(false)}
        onRefreshAll={refreshAll}
        renderSerialFooter={(detail) => (
          <IntegratorSerialLinkFooter key={detail.serialNumber} detail={detail} requests={requests} consumerAccounts={consumerAccounts} onClose={tracking.closeSerialDetail} />
        )}
      />
    </div>
  );
}
