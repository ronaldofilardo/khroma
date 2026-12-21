'use client';

import type { ReopenedRequestSummary } from '@/modules/equipment/server/equipment-receipt-reopen-service';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { EquipmentItemDto, IntegratorOptionDto } from '../types';
import { StockSerialDrawer } from '@/app/painel/distribuicao/stock-components/StockSerialDrawer';
import type { SerialDetailAsyncState } from '@/app/painel/distribuicao/stock-components/useStockTrackingState';
import { AssembleKitModal } from './AssembleKitModal';
import { DistributorReceiptDrawer } from './DistributorReceiptDrawer';
import { DistributorRequestSuporteModal, type InitialRequestData } from './DistributorRequestSuporteModal';
import { DistributorReturnFooter } from './DistributorReturnFooter';
import { FulfillRequestModal } from './FulfillRequestModal';

type OptionProduct = { readonly id: string; readonly code: string; readonly name: string; readonly description?: string | null };
export type QuickDispatchTarget = {
  readonly request: EquipmentRequestDto;
  readonly initialSerials: readonly string[];
};

type Props = {
  readonly detailState: SerialDetailAsyncState;
  readonly canReturn: boolean;
  readonly isReceiptDrawerOpen: boolean;
  readonly isSuporteModalOpen: boolean;
  readonly inTransitStock: readonly EquipmentItemDto[];
  readonly readyStock: readonly EquipmentItemDto[];
  readonly hardwareProducts: readonly OptionProduct[];
  readonly integrators: readonly IntegratorOptionDto[];
  readonly canEscalate: boolean;
  readonly suporteInitialData: InitialRequestData | null;
  readonly quickDispatch: QuickDispatchTarget | null;
  readonly onCloseDetail: () => void;
  readonly onSelectSerial: (serialNumber: string) => void;
  readonly onCloseReceiptDrawer: () => void;
  readonly onCloseSuporteModal: () => void;
  readonly onDispatchReopened: (summary: ReopenedRequestSummary) => void;
  readonly onCloseQuickDispatch: () => void;
  readonly onRefreshAll: () => void;
};

export function DistributorStockOverlays({
  detailState, canReturn, isReceiptDrawerOpen, isSuporteModalOpen,
  inTransitStock, readyStock, hardwareProducts, integrators, canEscalate, suporteInitialData, quickDispatch,
  onCloseDetail, onSelectSerial, onCloseReceiptDrawer, onCloseSuporteModal,
  onDispatchReopened, onCloseQuickDispatch, onRefreshAll,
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
        onDispatchReopened={onDispatchReopened}
      />
      {quickDispatch && quickDispatch.request.isKit && (
        <AssembleKitModal
          isOpen={true} key={quickDispatch.request.id} kitTarget={quickDispatch.request}
          readyStock={readyStock} inTransitStock={inTransitStock} integrators={integrators} canEscalate={canEscalate}
          initialSelectedSerials={quickDispatch.initialSerials}
          initialIntegratorOrgId={quickDispatch.request.requesterOrg?.id} initialRequestId={quickDispatch.request.id}
          initialConsumerAccountId={quickDispatch.request.consumerAccountId ?? undefined}
          initialConsumerName={quickDispatch.request.consumerAccount?.name ?? undefined}
          requiredCamerasCount={quickDispatch.request.kitCamerasCount ?? undefined}
          onClose={onCloseQuickDispatch} onSuccess={onRefreshAll}
        />
      )}
      {quickDispatch && !quickDispatch.request.isKit && (
        <FulfillRequestModal
          key={quickDispatch.request.id}
          target={quickDispatch.request}
          availableStock={readyStock}
          initialSelectedSerials={quickDispatch.initialSerials}
          onClose={onCloseQuickDispatch}
          onSuccess={onRefreshAll}
        />
      )}
      {isSuporteModalOpen && (
        <DistributorRequestSuporteModal
          isOpen={true} onClose={onCloseSuporteModal} onSuccess={onRefreshAll}
          products={hardwareProducts} initialData={suporteInitialData}
        />
      )}
    </>
  );
}
