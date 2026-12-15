'use client';

import type { EquipmentItemDto } from '../types';
import { StockSerialDrawer } from '@/app/painel/estoque/components/StockSerialDrawer';
import type { SerialDetailAsyncState } from '@/app/painel/estoque/components/useStockTrackingState';
import { DistributorReceiptDrawer } from './DistributorReceiptDrawer';
import { DistributorRequestSuporteModal, type InitialRequestData } from './DistributorRequestSuporteModal';
import { DistributorReturnFooter } from './DistributorReturnFooter';

type OptionProduct = { readonly id: string; readonly code: string; readonly name: string; readonly description?: string | null };

type Props = {
  readonly detailState: SerialDetailAsyncState;
  readonly canReturn: boolean;
  readonly isReceiptDrawerOpen: boolean;
  readonly isSuporteModalOpen: boolean;
  readonly inTransitStock: readonly EquipmentItemDto[];
  readonly hardwareProducts: readonly OptionProduct[];
  readonly suporteInitialData: InitialRequestData | null;
  readonly onCloseDetail: () => void;
  readonly onSelectSerial: (serialNumber: string) => void;
  readonly onCloseReceiptDrawer: () => void;
  readonly onCloseSuporteModal: () => void;
  readonly onRefreshAll: () => void;
};

export function DistributorStockOverlays({
  detailState, canReturn, isReceiptDrawerOpen, isSuporteModalOpen,
  inTransitStock, hardwareProducts, suporteInitialData,
  onCloseDetail, onSelectSerial, onCloseReceiptDrawer, onCloseSuporteModal, onRefreshAll,
}: Props) {
  return (
    <>
      <StockSerialDrawer
        state={detailState} onClose={onCloseDetail} onSelectSerial={onSelectSerial}
        renderActionFooter={(detail) => (
          <DistributorReturnFooter
            detail={detail} canReturn={canReturn} onSelectSerial={onSelectSerial}
            onReturnConfirmed={() => { onCloseDetail(); onRefreshAll(); }}
          />
        )}
      />
      <DistributorReceiptDrawer
        isOpen={isReceiptDrawerOpen} inTransitStock={inTransitStock}
        onClose={onCloseReceiptDrawer} onReceiptConfirmed={onRefreshAll}
      />
      {isSuporteModalOpen && (
        <DistributorRequestSuporteModal
          isOpen={true} onClose={onCloseSuporteModal} onSuccess={onRefreshAll}
          products={hardwareProducts} initialData={suporteInitialData}
        />
      )}
    </>
  );
}
