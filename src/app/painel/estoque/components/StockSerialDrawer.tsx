'use client';

import { useEffect, type ReactNode } from 'react';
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
  useEffect(() => {
    if (state.status === 'idle') return;
    const onKeyDown = (ev: KeyboardEvent) => { if (ev.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state.status, onClose]);

  if (state.status === 'idle') return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" role="dialog" aria-modal="true" aria-label="Detalhes da série">
      <div className="flex h-full w-full max-w-2xl flex-col bg-[var(--color-surface)] shadow-xl">
        <header className="flex items-center justify-between border-b border-[var(--color-border-subtle)] px-5 py-4">
          <div>
            <h2 className="font-mono text-base font-bold text-[var(--color-text-primary)]">
              {state.status === 'success' ? state.detail.serialNumber : state.serialNumber}
            </h2>
            {state.status === 'success' && (
              <p className="text-xs text-[var(--color-text-secondary)]">{state.detail.productLabel}</p>
            )}
          </div>
          <button
            type="button" onClick={onClose} aria-label="Fechar detalhes da série"
            className="rounded border border-[var(--color-border-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
          >
            Fechar
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {state.status === 'loading' && (
            <div className="space-y-3" aria-busy="true">
              <div className="h-16 rounded bg-[var(--color-surface-subtle)]" />
              <div className="h-32 rounded bg-[var(--color-surface-subtle)]" />
              <div className="h-40 rounded bg-[var(--color-surface-subtle)]" />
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
      </div>
    </div>
  );
}
