'use client';

import type { ReactNode } from 'react';
import type { StockSerialDetailDto } from '@/modules/equipment/server/stock-tracking-detail-types';
import { StockSerialDrawer } from '@/app/painel/distribuicao/stock-components/StockSerialDrawer';
import type { SerialDetailAsyncState } from '@/app/painel/distribuicao/stock-components/useStockTrackingState';
import type { EquipmentItemDto } from '../types';
import { IntegratorReceiptDrawer } from './IntegratorReceiptDrawer';
import { RequestEquipmentModal } from './RequestEquipmentModal';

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
          isOpen={true} onClose={() => { onCloseRequestModal(); onRefreshAll(); }}
          hardwareProducts={hardwareProducts} consumerAccounts={consumerAccounts} routingInfo={routingInfo}
        />
      )}
    </>
  );
}
