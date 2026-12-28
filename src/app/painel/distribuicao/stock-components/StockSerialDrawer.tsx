'use client';

import type { ReactNode } from 'react';
import { Drawer } from '@/design-system/primitives/drawer';
import type { StockSerialDetailDto } from '@/modules/equipment/server/stock-tracking-detail-types';
import { StockSerialContractsSection } from './StockSerialContractsSection';
import { StockSerialFinancialSection } from './StockSerialFinancialSection';
import { StockSerialKitSection } from './StockSerialKitSection';
import { StockSerialSummaryGrid } from './StockSerialSummaryGrid';
import { StockSerialTimelineSection } from './StockSerialTimelineSection';
import type { SerialDetailAsyncState } from './useStockTrackingState';

export function StockSerialDrawer({
  state,
  onClose,
  onSelectSerial,
  renderActionFooter,
}: {
  readonly state: SerialDetailAsyncState;
  readonly onClose: () => void;
  readonly onSelectSerial?: (serialNumber: string) => void;
  readonly renderActionFooter?: (detail: StockSerialDetailDto) => ReactNode;
}) {
  if (state.status === 'idle') return null;

  return (
    <Drawer
      isOpen
      onClose={onClose}
      size="2xl"
      titleMono
      title={state.status === 'success' ? state.detail.serialNumber : state.serialNumber}
      subtitle={state.status === 'success' ? state.detail.productLabel : undefined}
      closeLabel="Fechar detalhes da série"
    >
      <div className="space-y-5">
        {state.status === 'loading' && (
          <div role="status" aria-label="Carregando detalhes da série" aria-busy="true" className="space-y-3">
            <div className="h-16 animate-pulse rounded bg-[var(--surface-subtle)]" />
            <div className="h-32 animate-pulse rounded bg-[var(--surface-subtle)]" />
            <div className="h-40 animate-pulse rounded bg-[var(--surface-subtle)]" />
          </div>
        )}
        {state.status === 'error' && (
          <div role="alert" className="rounded border border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] p-3 text-xs text-[var(--status-danger-text)]">
            {state.message}
          </div>
        )}
        {state.status === 'success' && (
          <>
            <StockSerialSummaryGrid detail={state.detail} />
            <StockSerialKitSection kitInfo={state.detail.kitInfo} onSelectSerial={onSelectSerial} />
            <StockSerialContractsSection contractHistory={state.detail.contractHistory} />
            <StockSerialFinancialSection
              comodatoInstallments={state.detail.comodatoInstallments}
              licenseCharges={state.detail.licenseCharges}
            />
            <StockSerialTimelineSection movements={state.detail.movements} />
            {renderActionFooter?.(state.detail)}
          </>
        )}
      </div>
    </Drawer>
  );
}
