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
import { DistributorMyRequestsCard } from './DistributorMyRequestsCard';
import { DistributorRequestsCard } from './DistributorRequestsCard';
import type { InitialRequestData } from './DistributorRequestSuporteModal';
import { DistributorStockActionBar } from './DistributorStockActionBar';
import { DistributorStockOverlays, type QuickDispatchTarget } from './DistributorStockOverlays';
import { DistributorStockTrackingTab } from './DistributorStockTrackingTab';
import { DistributorWorkspaceTabs, type DistributorWorkspaceTab } from './DistributorWorkspaceTabs';

type OptionProduct = { readonly id: string; readonly code: string; readonly name: string; readonly description?: string | null };
type ViewProps = {
  readonly initialPage: StockTrackingPageDto; readonly operationalStock: readonly EquipmentItemDto[];
  readonly integrators: readonly IntegratorOptionDto[]; readonly receivedRequests: readonly EquipmentRequestDto[];
  readonly sentRequests: readonly EquipmentRequestDto[]; readonly hardwareProducts: readonly OptionProduct[];
  readonly canEscalate: boolean; readonly canFulfill: boolean; readonly canReturn: boolean;
  readonly initialBucket?: StockKpiBucket; readonly initialRequestCode?: string | null; readonly initialOrdersOpen?: boolean;
};

export function DistributorUnifiedStockView({
  initialPage, operationalStock, integrators, receivedRequests, sentRequests, hardwareProducts,
  canEscalate, canFulfill, canReturn, initialBucket = 'ALL', initialRequestCode = null, initialOrdersOpen = false,
}: ViewProps) {
  const router = useRouter();
  const [isReceiptDrawerOpen, setIsReceiptDrawerOpen] = useState(false);
  const [isSuporteModalOpen, setIsSuporteModalOpen] = useState(false);
  const [suporteInitialData, setSuporteInitialData] = useState<InitialRequestData | null>(null);
  const [quickDispatch, setQuickDispatch] = useState<QuickDispatchTarget | null>(null);
  const pendingReceivedCount = receivedRequests.filter((req) => req.status === 'PENDENTE').length;
  const openSentCount = sentRequests.filter((req) => req.status === 'PENDENTE').length;
  const [activeTab, setActiveTab] = useState<DistributorWorkspaceTab>(
    (initialOrdersOpen || pendingReceivedCount > 0) && !initialRequestCode ? 'received' : 'stock',
  );
  const tracking = useStockTrackingState(initialPage, {
    listAction: listDistributorStockTrackingAction, detailAction: getDistributorStockSerialDetailAction,
    initialSearch: initialRequestCode ?? '', initialBucket,
  });

  const inTransitStock = useMemo(() => operationalStock.filter((eq) => eq.status === 'EM_TRANSITO_GESTOR'), [operationalStock]);
  const readyStock = useMemo(() => operationalStock.filter((eq) => eq.status === 'ESTOQUE_GESTOR'), [operationalStock]);

  const { refreshNow } = tracking;
  const refreshAll = useCallback(() => { refreshNow(); router.refresh(); }, [refreshNow, router]);
  const openEscalate = (target: EquipmentRequestDto, missingQty?: number) => {
    setSuporteInitialData({
      originRequestId: target.id, productId: target.product.id, quantity: missingQty ?? target.quantity,
      notes: `Remessa para atender solicitação do integrador ${target.requesterOrg?.name ?? 'Integrador'}`,
    });
    setIsSuporteModalOpen(true);
  };
  const openNewSuporte = () => { setSuporteInitialData(null); setIsSuporteModalOpen(true); };
  const handleDispatchReopened = useCallback((summary: ReopenedRequestSummary) => {
    const match = receivedRequests.find((req) => req.id === summary.id);
    setIsReceiptDrawerOpen(false);
    refreshAll();
    if (match) setQuickDispatch({ request: match, initialSerials: summary.receivedSerials });
  }, [receivedRequests, refreshAll]);
  const filterByRequestCode = (code: string) => { setActiveTab('stock'); tracking.setSearchDraft(code); tracking.updateQuery({ search: code, bucket: 'ALL' }); };

  return (
    <div className="flex flex-col gap-4">
      <DistributorStockActionBar
        inTransitCount={inTransitStock.length} canEscalate={canEscalate} isRefreshing={tracking.isLoading}
        onOpenNewSuporteRequest={openNewSuporte} onOpenReceiptDrawer={() => setIsReceiptDrawerOpen(true)} onRefresh={refreshAll}
      />
      <DistributorWorkspaceTabs
        activeTab={activeTab} stockTotalCount={tracking.pageData.kpis.total}
        pendingReceivedCount={pendingReceivedCount} receivedTotalCount={receivedRequests.length}
        openSentCount={openSentCount} sentTotalCount={sentRequests.length} onSelectTab={setActiveTab}
      />
      <div id={`dist-panel-${activeTab}`} role="tabpanel" aria-labelledby={`dist-tab-${activeTab}`}>
        {activeTab === 'stock' && (
          <DistributorStockTrackingTab tracking={tracking} products={hardwareProducts} integrators={integrators} onSelectRequestCode={filterByRequestCode} />
        )}
        {activeTab === 'received' && (
          <DistributorRequestsCard
            requests={receivedRequests} readyStock={readyStock} inTransitStock={inTransitStock} integrators={integrators}
            canEscalate={canEscalate} canFulfill={canFulfill} onOpenRequestSuporte={canEscalate ? openEscalate : undefined} onOperationSuccess={refreshAll}
          />
        )}
        {activeTab === 'sent' && <DistributorMyRequestsCard myRequests={sentRequests} />}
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
