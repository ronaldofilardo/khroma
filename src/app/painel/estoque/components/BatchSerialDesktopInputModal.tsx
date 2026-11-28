'use client';

import { BatchSerialExistingList } from './BatchSerialExistingList';
import { BatchSerialMissingInputs } from './BatchSerialMissingInputs';
import { BatchProductFallbackSelect } from './BatchProductFallbackSelect';
import { useBatchSerialModalState } from './useBatchSerialModalState';
import type { BatchItemDto, OptionDto } from '../types';

export function BatchSerialDesktopInputModal({
  batch,
  products = [],
  onClose,
}: {
  readonly batch: BatchItemDto | null;
  readonly products?: readonly OptionDto[];
  readonly onClose: () => void;
}) {
  const {
    formAction,
    isPending,
    isOk,
    activeMessage,
    availableProducts,
    selectedProductId,
    setSelectedProductId,
    effectiveProductId,
    missingSerials,
    filledSerials,
    currentCount,
    handleUpdateSerial,
    handleSubmit,
  } = useBatchSerialModalState({ batch, products, onClose });

  if (!batch) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-lg border border-[var(--border-default)] bg-[var(--surface-overlay)] p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="mb-4 flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">🏷️ Inserir Seriais — Lote {batch.code}</h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              {batch.supplier.name} • {batch.product?.name ?? 'Hardware'} ({currentCount} de {batch.expectedQuantity} conferidos)
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-[var(--text-muted)] hover:text-[var(--text-primary)]">✕</button>
        </div>

        {activeMessage && (
          <div className={`mb-4 rounded border p-3 text-xs font-semibold ${
            isOk ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400' : 'border-red-500/30 bg-red-500/10 text-red-400'
          }`}>{activeMessage}</div>
        )}

        <form action={formAction} onSubmit={handleSubmit} className="flex flex-col gap-3.5 text-xs">
          <input type="hidden" name="batchId" value={batch.id} />
          <input type="hidden" name="serialsText" value={filledSerials.join('\n')} />
          <input type="hidden" name="productId" value={effectiveProductId} />

          {!batch.product && (
            <BatchProductFallbackSelect products={availableProducts} selectedProductId={selectedProductId} onSelectProduct={setSelectedProductId} />
          )}

          <BatchSerialExistingList inventories={batch.inventories} totalExpected={batch.expectedQuantity} />
          <BatchSerialMissingInputs serialValues={missingSerials} startIndex={currentCount} onChangeSerial={handleUpdateSerial} />
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
            <button type="button" onClick={onClose} className="rounded border border-[var(--border-default)] px-3 py-1.5 font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors">
              Cancelar
            </button>
            <button type="submit" disabled={isPending || filledSerials.length === 0} className="rounded bg-indigo-600 px-4 py-1.5 font-semibold text-white hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
              {isPending ? 'Gravando...' : `Dar Entrada dos Seriais (${filledSerials.length})`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
