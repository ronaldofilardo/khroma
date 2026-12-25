'use client';

import type { ReactNode } from 'react';
import dynamic from 'next/dynamic';
import type { StockSerialDetailDto } from '@/modules/equipment/server/stock-tracking-detail-types';
import type { SerialDetailAsyncState } from '@/app/painel/distribuicao/stock-components/useStockTrackingState';
import type { EquipmentItemDto } from '../types';

const StockSerialDrawer = dynamic(() => import('@/app/painel/distribuicao/stock-components/StockSerialDrawer').then((mod) => mod.StockSerialDrawer), { ssr: false });
const IntegratorReceiptDrawer = dynamic(() => import('./IntegratorReceiptDrawer').then((mod) => mod.IntegratorReceiptDrawer), { ssr: false });
const RequestEquipmentModal = dynamic(() => import('./RequestEquipmentModal').then((mod) => mod.RequestEquipmentModal), { ssr: false });

type OptionProduct = { readonly id: string; readonly code: string; readonly name: string };
type OptionConsumer = { readonly id: string; readonly name: string };

type Props = {
  readonly detailState: SerialDetailAsyncState;
  readonly isReceiptDrawerOpen: boolean;
  readonly isRequestModalOpen: boolean;
  readonly inTransitItems: readonly EquipmentItemDto[];
  readonly hardwareProducts: readonly OptionProduct[];
  readonly consumerAccounts: readonly OptionConsumer[];
  readonly routingInfo: { readonly destination: string; readonly targetName: string };
  readonly onCloseDetail: () => void;
  readonly onSelectSerial: (serialNumber: string) => void;
  readonly onCloseReceiptDrawer: () => void;
  readonly onCloseRequestModal: () => void;
  readonly onRefreshAll: () => void;
  readonly renderSerialFooter?: (detail: StockSerialDetailDto) => ReactNode;
};

export function IntegratorStockOverlays({
  detailState, isReceiptDrawerOpen, isRequestModalOpen, inTransitItems,
  hardwareProducts, consumerAccounts, routingInfo,
  onCloseDetail, onSelectSerial, onCloseReceiptDrawer, onCloseRequestModal,
  onRefreshAll, renderSerialFooter,
}: Props) {
  return (
    <>
      <StockSerialDrawer
        state={detailState} onClose={onCloseDetail} onSelectSerial={onSelectSerial}
        renderActionFooter={renderSerialFooter}
      />
      <IntegratorReceiptDrawer
        isOpen={isReceiptDrawerOpen} inTransitItems={inTransitItems}
        onClose={onCloseReceiptDrawer} onReceiptConfirmed={onRefreshAll}
      />
      {isRequestModalOpen && (
        <RequestEquipmentModal
          isOpen={true} onClose={onCloseRequestModal} onSuccess={onRefreshAll}
          hardwareProducts={hardwareProducts} consumerAccounts={consumerAccounts} routingInfo={routingInfo}
        />
      )}
    </>
  );
}
