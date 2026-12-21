'use client';

import { useCallback, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { StockKpiBucket } from '@/modules/equipment/domain/stock-tracking-stage-types';
import {
  getDistributorStockSerialDetailAction, listDistributorStockTrackingAction,
} from '@/modules/equipment/server/distributor-stock-tracking-action';
import type { StockTrackingPageDto } from '@/modules/equipment/server/stock-tracking-types';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import { useStockTrackingState } from '@/app/painel/distribuicao/stock-components/useStockTrackingState';
import type { ReopenedRequestSummary } from '@/modules/equipment/server/equipment-receipt-reopen-service';
import type { EquipmentItemDto, IntegratorOptionDto } from '../types';
import type { InitialRequestData } from './DistributorRequestSuporteModal';
import { DistributorStockActionBar } from './DistributorStockActionBar';
import { DistributorStockOverlays, type QuickDispatchTarget } from './DistributorStockOverlays';
import { DistributorTabPanel } from './DistributorTabPanel';
import { DistributorWorkspaceTabs } from './DistributorWorkspaceTabs';
import { useLazyDistributorTabs } from './useLazyDistributorTabs';

type OptionProduct = { readonly id: string; readonly code: string; readonly name: string; readonly description?: string | null };
type ViewProps = {
  readonly initialPage: StockTrackingPageDto; readonly initialOperationalStock?: readonly EquipmentItemDto[] | null;
  readonly initialReceivedRequests?: readonly EquipmentRequestDto[] | null; readonly integrators: readonly IntegratorOptionDto[];
  readonly hardwareProducts: readonly OptionProduct[]; readonly canEscalate: boolean; readonly canFulfill: boolean;
  readonly canReturn: boolean; readonly initialBucket?: StockKpiBucket; readonly initialRequestCode?: string | null; readonly initialOrdersOpen?: boolean;
};

export function DistributorUnifiedStockView({
  initialPage, initialOperationalStock = null, initialReceivedRequests = null, integrators, hardwareProducts,
  canEscalate, canFulfill, canReturn, initialBucket = 'ALL', initialRequestCode = null, initialOrdersOpen = false,
}: ViewProps) {
  const router = useRouter();
  const [isReceiptDrawerOpen, setIsReceiptDrawerOpen] = useState(false);
  const [isSuporteModalOpen, setIsSuporteModalOpen] = useState(false);
  const [suporteInitialData, setSuporteInitialData] = useState<InitialRequestData | null>(null);
  const [quickDispatch, setQuickDispatch] = useState<QuickDispatchTarget | null>(null);
  const tabs = useLazyDistributorTabs({
    initialTab: initialOrdersOpen && !initialRequestCode ? 'received' : 'stock',
    initialOperationalStock, initialReceived: initialReceivedRequests,
  });
  const tracking = useStockTrackingState(initialPage, {
    listAction: listDistributorStockTrackingAction, detailAction: getDistributorStockSerialDetailAction,
    initialSearch: initialRequestCode ?? '', initialBucket,
  });
  const operationalStock = useMemo(() => tabs.operationalStock ?? [], [tabs.operationalStock]);
  const inTransitStock = useMemo(() => operationalStock.filter((eq) => eq.status === 'EM_TRANSITO_GESTOR'), [operationalStock]);
  const readyStock = useMemo(() => operationalStock.filter((eq) => eq.status === 'ESTOQUE_GESTOR'), [operationalStock]);
  const { refreshNow } = tracking;
  const { reloadActiveTab, ensureOperationalStock, ensureReceivedRequests, selectTab } = tabs;
  const refreshAll = useCallback(() => { refreshNow(); reloadActiveTab(); router.refresh(); }, [refreshNow, reloadActiveTab, router]);
  const openEscalate = (target: EquipmentRequestDto, missingQty?: number) => {
    setSuporteInitialData({
      originRequestId: target.id, productId: target.product.id, quantity: missingQty ?? target.quantity,
      notes: `Remessa para atender solicitação do integrador ${target.requesterOrg?.name ?? 'Integrador'}`,
    });
    setIsSuporteModalOpen(true);
  };
  const handleDispatchReopened = useCallback((summary: ReopenedRequestSummary) => {
    setIsReceiptDrawerOpen(false);
    refreshAll();
    void ensureReceivedRequests().then((list) => {
      const match = list.find((req) => req.id === summary.id);
      if (match) setQuickDispatch({ request: match, initialSerials: summary.receivedSerials });
    });
  }, [ensureReceivedRequests, refreshAll]);
  const filterByRequestCode = (code: string) => { selectTab('stock'); tracking.setSearchDraft(code); tracking.updateQuery({ search: code, bucket: 'ALL' }); };

  return (
    <div className="flex flex-col gap-4">
      <DistributorStockActionBar
        inTransitCount={tabs.operationalStock ? inTransitStock.length : undefined}
        canEscalate={canEscalate} isRefreshing={tracking.isLoading || tabs.isLoadingTab}
        onOpenNewSuporteRequest={() => { setSuporteInitialData(null); setIsSuporteModalOpen(true); }}
        onOpenReceiptDrawer={() => { void ensureOperationalStock(); setIsReceiptDrawerOpen(true); }} onRefresh={refreshAll}
      />
      <DistributorWorkspaceTabs activeTab={tabs.activeTab} onSelectTab={selectTab} />
      {tabs.tabError && (
        <div role="alert" className="rounded border border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] p-3 text-xs text-[var(--status-danger-text)]">{tabs.tabError}</div>
      )}
      <div id={`dist-panel-${tabs.activeTab}`} role="tabpanel" aria-labelledby={`dist-tab-${tabs.activeTab}`}>
        <DistributorTabPanel
          activeTab={tabs.activeTab} isLoadingTab={tabs.isLoadingTab} tracking={tracking} hardwareProducts={hardwareProducts}
          integrators={integrators} receivedRequests={tabs.receivedRequests} sentRequests={tabs.sentRequests}
          readyStock={readyStock} inTransitStock={inTransitStock} canEscalate={canEscalate} canFulfill={canFulfill}
          onSelectRequestCode={filterByRequestCode} onOpenEscalate={canEscalate ? openEscalate : undefined} onRefreshAll={refreshAll}
        />
      </div>
      <DistributorStockOverlays
        detailState={tracking.detailState} canReturn={canReturn} isReceiptDrawerOpen={isReceiptDrawerOpen} isSuporteModalOpen={isSuporteModalOpen}
        inTransitStock={inTransitStock} readyStock={readyStock} hardwareProducts={hardwareProducts} integrators={integrators} canEscalate={canEscalate}
        suporteInitialData={suporteInitialData} quickDispatch={quickDispatch}
        onCloseDetail={tracking.closeSerialDetail} onSelectSerial={(sn) => { void tracking.openSerialDetail(sn); }}
        onCloseReceiptDrawer={() => setIsReceiptDrawerOpen(false)} onCloseSuporteModal={() => setIsSuporteModalOpen(false)}
        onDispatchReopened={handleDispatchReopened} onCloseQuickDispatch={() => setQuickDispatch(null)} onRefreshAll={refreshAll}
      />
    </div>
  );
}
