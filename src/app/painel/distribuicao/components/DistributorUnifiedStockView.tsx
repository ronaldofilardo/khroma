'use client';

import { useCallback, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  getDistributorStockSerialDetailAction, listDistributorStockTrackingAction,
} from '@/modules/equipment/server/distributor-stock-tracking-action';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import { useStockTrackingState } from '@/app/painel/distribuicao/stock-components/useStockTrackingState';
import type { ReopenedRequestSummary } from '@/modules/equipment/server/equipment-receipt-reopen-service';
import type { DistributorUnifiedStockViewProps } from './distributor-stock-view-types';
import type { InitialRequestData } from './DistributorRequestSuporteModal';
import { DistributorStockActionBar } from './DistributorStockActionBar';
import { DistributorStockOverlays, type QuickDispatchTarget } from './DistributorStockOverlays';
import { DistributorTabPanel } from './DistributorTabPanel';
import { DistributorWorkspaceTabs, type DistributorWorkspaceTab } from './DistributorWorkspaceTabs';
import { useDistributorConsolidatedTab } from './useDistributorConsolidatedTab';
import { useLazyDistributorTabs } from './useLazyDistributorTabs';

function resolveInitialDistributorTab(
  initialTab?: DistributorWorkspaceTab,
  initialOrdersOpen?: boolean,
  initialRequestCode?: string | null,
): DistributorWorkspaceTab {
  if (initialTab) return initialTab;
  if (initialOrdersOpen && !initialRequestCode) return 'received';
  return 'consolidated';
}

export function DistributorUnifiedStockView({
  initialPage, initialConsolidated = null, initialOperationalStock = null, initialReceivedRequests = null, integrators, hardwareProducts,
  canEscalate, canFulfill, canReturn, initialBucket = 'ALL', initialRequestCode = null, initialOrdersOpen = false, initialTab,
}: DistributorUnifiedStockViewProps) {
  const router = useRouter();
  const [isReceiptDrawerOpen, setIsReceiptDrawerOpen] = useState(false);
  const [isSuporteModalOpen, setIsSuporteModalOpen] = useState(false);
  const [suporteInitialData, setSuporteInitialData] = useState<InitialRequestData | null>(null);
  const [quickDispatch, setQuickDispatch] = useState<QuickDispatchTarget | null>(null);
  const overview = useDistributorConsolidatedTab(initialConsolidated);
  const resolvedInitialTab = resolveInitialDistributorTab(initialTab, initialOrdersOpen, initialRequestCode);
  const tabs = useLazyDistributorTabs({ initialTab: resolvedInitialTab, initialOperationalStock, initialReceived: initialReceivedRequests });
  const tracking = useStockTrackingState(initialPage, {
    listAction: listDistributorStockTrackingAction, detailAction: getDistributorStockSerialDetailAction,
    initialSearch: initialRequestCode ?? '', initialBucket,
  });
  const operationalStock = useMemo(() => tabs.operationalStock ?? [], [tabs.operationalStock]);
  const inTransitStock = useMemo(() => operationalStock.filter((eq) => eq.status === 'EM_TRANSITO_GESTOR'), [operationalStock]);
  const readyStock = useMemo(() => operationalStock.filter((eq) => eq.status === 'ESTOQUE_GESTOR'), [operationalStock]);
  const { refreshNow } = tracking;
  const { reloadActiveTab, ensureOperationalStock, ensureReceivedRequests, selectTab } = tabs;
  const { loadConsolidated, invalidateConsolidated } = overview;
  const handleSelectTab = useCallback((nextTab: DistributorWorkspaceTab) => { selectTab(nextTab); if (nextTab === 'consolidated') void loadConsolidated(); }, [selectTab, loadConsolidated]);
  const refreshAll = useCallback(() => {
    refreshNow(); reloadActiveTab(); router.refresh();
    if (tabs.activeTab === 'consolidated') void loadConsolidated(); else invalidateConsolidated();
  }, [refreshNow, reloadActiveTab, router, tabs.activeTab, loadConsolidated, invalidateConsolidated]);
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

  const activeError = tabs.activeTab === 'consolidated' ? overview.consolidatedError : tabs.tabError;
  return (
    <div className="flex flex-col gap-4">
      <DistributorStockActionBar
        inTransitCount={tabs.operationalStock ? inTransitStock.length : undefined}
        canEscalate={canEscalate} isRefreshing={tracking.isLoading || tabs.isLoadingTab || overview.isLoadingConsolidated}
        onOpenNewSuporteRequest={() => { setSuporteInitialData(null); setIsSuporteModalOpen(true); }}
        onOpenReceiptDrawer={() => { void ensureOperationalStock(); setIsReceiptDrawerOpen(true); }} onRefresh={refreshAll}
      />
      <DistributorWorkspaceTabs activeTab={tabs.activeTab} onSelectTab={handleSelectTab} />
      {activeError && <div role="alert" className="rounded border border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] p-3 text-xs text-[var(--status-danger-text)]">{activeError}</div>}
      <div id={`dist-panel-${tabs.activeTab}`} role="tabpanel" aria-labelledby={`dist-tab-${tabs.activeTab}`}>
        <DistributorTabPanel
          activeTab={tabs.activeTab} isLoadingTab={tabs.isLoadingTab || overview.isLoadingConsolidated} consolidated={overview.consolidated}
          tracking={tracking} hardwareProducts={hardwareProducts} integrators={integrators}
          receivedRequests={tabs.receivedRequests} sentRequests={tabs.sentRequests} readyStock={readyStock} inTransitStock={inTransitStock}
          canEscalate={canEscalate} canFulfill={canFulfill} onSelectRequestCode={filterByRequestCode} onSelectTab={handleSelectTab}
          onOpenEscalate={canEscalate ? openEscalate : undefined} onRefreshAll={refreshAll}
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
