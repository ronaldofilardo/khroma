'use client';

import dynamic from 'next/dynamic';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { DistributorConsolidatedPayloadDto } from '@/modules/equipment/server/partner-consolidated-types';
import type { useStockTrackingState } from '@/app/painel/distribuicao/stock-components/useStockTrackingState';
import type { EquipmentItemDto, IntegratorOptionDto } from '../types';
import { DistributorStockTrackingTab } from './DistributorStockTrackingTab';
import type { DistributorWorkspaceTab } from './DistributorWorkspaceTabs';

function TabSkeleton() {
  return <div className="h-48 animate-pulse rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)]" />;
}
const DistributorConsolidatedTab = dynamic(
  () => import('./DistributorConsolidatedTab').then((mod) => mod.DistributorConsolidatedTab),
  { loading: TabSkeleton },
);
const DistributorRequestsCard = dynamic(() => import('./DistributorRequestsCard').then((mod) => mod.DistributorRequestsCard), { loading: TabSkeleton });
const DistributorMyRequestsCard = dynamic(() => import('./DistributorMyRequestsCard').then((mod) => mod.DistributorMyRequestsCard), { loading: TabSkeleton });

type OptionProduct = { readonly id: string; readonly code: string; readonly name: string; readonly description?: string | null };

type Props = {
  readonly activeTab: DistributorWorkspaceTab;
  readonly isLoadingTab: boolean;
  readonly consolidated: DistributorConsolidatedPayloadDto | null;
  readonly tracking: ReturnType<typeof useStockTrackingState>;
  readonly hardwareProducts: readonly OptionProduct[];
  readonly integrators: readonly IntegratorOptionDto[];
  readonly receivedRequests: readonly EquipmentRequestDto[] | null;
  readonly sentRequests: readonly EquipmentRequestDto[] | null;
  readonly readyStock: readonly EquipmentItemDto[];
  readonly inTransitStock: readonly EquipmentItemDto[];
  readonly canEscalate: boolean;
  readonly canFulfill: boolean;
  readonly onSelectRequestCode: (code: string) => void;
  readonly onSelectTab: (tab: DistributorWorkspaceTab) => void;
  readonly onOpenEscalate?: (target: EquipmentRequestDto, missingQty?: number) => void;
  readonly onRefreshAll: () => void;
};

export function DistributorTabPanel(props: Props) {
  const { activeTab, isLoadingTab } = props;
  if (activeTab === 'consolidated') {
    if (isLoadingTab && !props.consolidated) return <TabSkeleton />;
    return (
      <DistributorConsolidatedTab
        payload={props.consolidated}
        onOpenSent={() => props.onSelectTab('sent')}
        onOpenReceived={() => props.onSelectTab('received')}
        onOpenStock={() => props.onSelectTab('stock')}
      />
    );
  }
  if (activeTab === 'stock') {
    return (
      <DistributorStockTrackingTab
        tracking={props.tracking}
        products={props.hardwareProducts}
        integrators={props.integrators}
        onSelectRequestCode={props.onSelectRequestCode}
      />
    );
  }
  if (activeTab === 'received') {
    if (isLoadingTab && !props.receivedRequests) return <TabSkeleton />;
    return (
      <DistributorRequestsCard
        requests={props.receivedRequests ?? []}
        readyStock={props.readyStock}
        inTransitStock={props.inTransitStock}
        integrators={props.integrators}
        canEscalate={props.canEscalate}
        canFulfill={props.canFulfill}
        onOpenRequestSuporte={props.onOpenEscalate}
        onOperationSuccess={props.onRefreshAll}
      />
    );
  }
  if (isLoadingTab && !props.sentRequests) return <TabSkeleton />;
  return <DistributorMyRequestsCard myRequests={props.sentRequests ?? []} />;
}
