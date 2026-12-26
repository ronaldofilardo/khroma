'use client';

import dynamic from 'next/dynamic';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { ConsolidatedOverviewPayloadDto } from '@/modules/equipment/server/consolidated-overview-types';
import type { DemandTabPayloadDto } from '@/modules/equipment/server/demand-consolidation-types';
import type { BatchItemDto, OptionDto } from '../stock-types';
import { StockTrackingTab } from './StockTrackingTab';
import type { StockWorkspaceTab } from './StockWorkspaceTabs';
import type { SuporteDispatchPayload } from './useLazySuporteTabs';
import type { useStockTrackingState } from './useStockTrackingState';

function TabSkeleton() {
  return <div className="h-48 animate-pulse rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)]" />;
}
const ConsolidatedOverviewTab = dynamic(
  () => import('../consolidated-components/ConsolidatedOverviewTab').then((mod) => mod.ConsolidatedOverviewTab),
  { loading: TabSkeleton },
);
const BatchesListCard = dynamic(() => import('./BatchesListCard').then((mod) => mod.BatchesListCard), { loading: TabSkeleton });
const DemandAndPurchasesTab = dynamic(
  () => import('../demand-components/DemandAndPurchasesTab').then((mod) => mod.DemandAndPurchasesTab),
  { loading: TabSkeleton },
);
const DispatchToDistributorCard = dynamic(
  () => import('./DispatchToDistributorCard').then((mod) => mod.DispatchToDistributorCard),
  { loading: TabSkeleton },
);
const SuporteRequestsCard = dynamic(() => import('./SuporteRequestsCard').then((mod) => mod.SuporteRequestsCard), { loading: TabSkeleton });

type Props = {
  readonly activeTab: StockWorkspaceTab;
  readonly isLoadingTab: boolean;
  readonly consolidated: ConsolidatedOverviewPayloadDto | null;
  readonly tracking: ReturnType<typeof useStockTrackingState>;
  readonly products: readonly OptionDto[];
  readonly distributors: readonly OptionDto[];
  readonly batchCodes: readonly string[];
  readonly batches: readonly BatchItemDto[] | null;
  readonly dispatch: SuporteDispatchPayload | null;
  readonly demand: DemandTabPayloadDto | null;
  readonly supportTabRequests: readonly EquipmentRequestDto[];
  readonly onReloadDemand: () => void;
  readonly onStockMutated: () => void;
  readonly onOpenDemandTab: () => void;
  readonly onOpenDispatchTab: () => void;
  readonly onOpenStockTab: () => void;
  readonly onOpenCreateModal: () => void;
};

function DispatchSection({
  dispatch, distributors, supportTabRequests, onStockMutated, onOpenDemandTab,
}: {
  readonly dispatch: SuporteDispatchPayload | null;
  readonly distributors: readonly OptionDto[];
  readonly supportTabRequests: readonly EquipmentRequestDto[];
  readonly onStockMutated: () => void;
  readonly onOpenDemandTab: () => void;
}) {
  const inventory = dispatch?.availableStock ?? [];
  return (
    <div className="flex flex-col gap-4">
      <DispatchToDistributorCard
        inventory={inventory} distributors={distributors} requests={dispatch?.requests ?? []}
        comodatoBoletos={dispatch?.comodatoBoletos ?? []} distributorHeldStock={dispatch?.distributorHeldStock}
        incomingByProduct={dispatch?.incomingByProduct}
        onStockMutated={onStockMutated} onOpenDemandTab={onOpenDemandTab}
      />
      <SuporteRequestsCard requests={supportTabRequests} inventory={inventory} onStockMutated={onStockMutated} />
    </div>
  );
}

export function StockTabPanel(props: Props) {
  if (props.activeTab === 'consolidated') {
    if (props.isLoadingTab && !props.consolidated) return <TabSkeleton />;
    return (
      <ConsolidatedOverviewTab
        payload={props.consolidated}
        onOpenDemand={props.onOpenDemandTab}
        onOpenDispatch={props.onOpenDispatchTab}
        onOpenStock={props.onOpenStockTab}
      />
    );
  }
  if (props.activeTab === 'stock') {
    return <StockTrackingTab tracking={props.tracking} products={props.products} distributors={props.distributors} batchCodes={props.batchCodes} />;
  }
  if (props.activeTab === 'batches') {
    if (props.isLoadingTab && !props.batches) return <TabSkeleton />;
    return <BatchesListCard batches={props.batches ?? []} products={props.products} onOpenCreateModal={props.onOpenCreateModal} onSerialsMutated={props.onStockMutated} />;
  }
  if (props.activeTab === 'demand') {
    if (props.isLoadingTab && !props.demand) return <TabSkeleton />;
    return <DemandAndPurchasesTab payload={props.demand} onReload={props.onReloadDemand} />;
  }
  if (props.isLoadingTab && !props.dispatch) return <TabSkeleton />;
  return <DispatchSection dispatch={props.dispatch} distributors={props.distributors} supportTabRequests={props.supportTabRequests} onStockMutated={props.onStockMutated} onOpenDemandTab={props.onOpenDemandTab} />;
}
