'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { StockKpiBucket } from '@/modules/equipment/domain/stock-tracking-stage-types';
import {
  getIntegratorStockSerialDetailAction, listIntegratorStockTrackingAction,
} from '@/modules/equipment/server/integrator-stock-tracking-action';
import type { StockTrackingPageDto } from '@/modules/equipment/server/stock-tracking-types';
import { StockKpiStrip } from '@/app/painel/estoque/components/StockKpiStrip';
import { StockSerialDrawer } from '@/app/painel/estoque/components/StockSerialDrawer';
import { StockTrackingFilterBar } from '@/app/painel/estoque/components/StockTrackingFilterBar';
import { StockTrackingTable } from '@/app/painel/estoque/components/StockTrackingTable';
import { useStockTrackingState } from '@/app/painel/estoque/components/useStockTrackingState';
import type { EquipmentItemDto, EquipmentRequestDto } from '../types';
import { IntegratorOpenRequestsPanel } from './IntegratorOpenRequestsPanel';
import { IntegratorReceiptDrawer } from './IntegratorReceiptDrawer';
import { IntegratorStockActionBar } from './IntegratorStockActionBar';
import { RequestEquipmentModal } from './RequestEquipmentModal';

type OptionProduct = { readonly id: string; readonly code: string; readonly name: string };
type OptionConsumer = { readonly id: string; readonly name: string };

type ViewProps = {
  readonly initialPage: StockTrackingPageDto;
  readonly inTransitItems: readonly EquipmentItemDto[];
  readonly requests: readonly EquipmentRequestDto[];
  readonly hardwareProducts: readonly OptionProduct[];
  readonly routingInfo: { readonly destination: string; readonly targetName: string };
  readonly consumerAccounts?: readonly OptionConsumer[];
  readonly initialBucket?: StockKpiBucket;
  readonly initialRequestCode?: string | null;
  readonly initialRequestsOpen?: boolean;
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

  const refreshAll = useCallback(() => {
    tracking.refreshNow();
    router.refresh();
  }, [tracking, router]);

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
      <StockSerialDrawer
        state={tracking.detailState} onClose={tracking.closeSerialDetail}
        onSelectSerial={(sn) => { void tracking.openSerialDetail(sn); }}
      />
      <IntegratorReceiptDrawer
        isOpen={isReceiptDrawerOpen} inTransitItems={inTransitItems}
        onClose={() => setIsReceiptDrawerOpen(false)} onReceiptConfirmed={refreshAll}
      />
      {isRequestModalOpen && (
        <RequestEquipmentModal
          isOpen={true} onClose={() => { setIsRequestModalOpen(false); refreshAll(); }}
          hardwareProducts={hardwareProducts} consumerAccounts={consumerAccounts} routingInfo={routingInfo}
        />
      )}
    </div>
  );
}
