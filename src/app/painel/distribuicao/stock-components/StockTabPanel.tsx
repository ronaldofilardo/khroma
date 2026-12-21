'use client';

import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { BatchItemDto, OptionDto } from '../stock-types';
import { BatchesListCard } from './BatchesListCard';
import { DispatchToDistributorCard } from './DispatchToDistributorCard';
import { StockTrackingTab } from './StockTrackingTab';
import type { StockWorkspaceTab } from './StockWorkspaceTabs';
import { SuporteRequestsCard } from './SuporteRequestsCard';
import type { SuporteDispatchPayload } from './useLazySuporteTabs';
import type { useStockTrackingState } from './useStockTrackingState';

type Props = {
  readonly activeTab: StockWorkspaceTab;
  readonly isLoadingTab: boolean;
  readonly tracking: ReturnType<typeof useStockTrackingState>;
  readonly products: readonly OptionDto[];
  readonly distributors: readonly OptionDto[];
  readonly batchCodes: readonly string[];
  readonly batches: readonly BatchItemDto[] | null;
  readonly dispatch: SuporteDispatchPayload | null;
  readonly supportTabRequests: readonly EquipmentRequestDto[];
  readonly onOpenCreateModal: () => void;
};

function TabSkeleton() {
  return <div className="h-48 animate-pulse rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)]" />;
}

function DispatchSection({
  dispatch,
  distributors,
  supportTabRequests,
}: {
  readonly dispatch: SuporteDispatchPayload | null;
  readonly distributors: readonly OptionDto[];
  readonly supportTabRequests: readonly EquipmentRequestDto[];
}) {
  const inventory = dispatch?.availableStock ?? [];
  return (
    <div className="flex flex-col gap-6">
      <DispatchToDistributorCard
        inventory={inventory}
        distributors={distributors}
        requests={dispatch?.requests ?? []}
        comodatoBoletos={dispatch?.comodatoBoletos ?? []}
      />
      <SuporteRequestsCard requests={supportTabRequests} inventory={inventory} />
    </div>
  );
}

export function StockTabPanel(props: Props) {
  if (props.activeTab === 'stock') {
    return (
      <StockTrackingTab
        tracking={props.tracking}
        products={props.products}
        distributors={props.distributors}
        batchCodes={props.batchCodes}
      />
    );
  }
  if (props.activeTab === 'batches') {
    if (props.isLoadingTab && !props.batches) return <TabSkeleton />;
    return (
      <BatchesListCard
        batches={props.batches ?? []}
        products={props.products}
        onOpenCreateModal={props.onOpenCreateModal}
      />
    );
  }
  if (props.isLoadingTab && !props.dispatch) return <TabSkeleton />;
  return (
    <DispatchSection
      dispatch={props.dispatch}
      distributors={props.distributors}
      supportTabRequests={props.supportTabRequests}
    />
  );
}
