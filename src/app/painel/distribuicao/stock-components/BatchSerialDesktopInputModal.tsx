'use client';

import { Modal } from '@/design-system/primitives/modal';
import { BatchSerialExistingList } from './BatchSerialExistingList';
import { BatchSerialMissingInputs } from './BatchSerialMissingInputs';
import { BatchProductFallbackSelect } from './BatchProductFallbackSelect';
import { useBatchSerialModalState } from './useBatchSerialModalState';
import type { BatchItemDto, OptionDto } from '../stock-types';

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
    loadedSerials,
    handleUpdateSerial,
    handleSubmit,
  } = useBatchSerialModalState({ batch, products, onClose });

  return (
    <Modal
      isOpen={batch !== null}
      onClose={onClose}
      confirmOnDismiss={false}
      size="lg"
      title={`Inserir Seriais — Lote ${batch?.code ?? ''}`}
      description={batch ? `${batch.supplier.name} • ${batch.product?.name ?? 'Hardware'} (${currentCount} de ${batch.expectedQuantity} conferidos)` : undefined}
    >
      {batch && (
        <>
          {activeMessage && (
            <div className={`mb-4 rounded border p-3 text-xs font-semibold ${
              isOk ? 'border-[var(--status-active-border)] bg-[var(--status-active-surface)] text-[var(--status-active-text)]' : 'border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]'
            }`}>{activeMessage}</div>
          )}

          <form action={formAction} onSubmit={handleSubmit} className="flex flex-col gap-3.5 text-xs">
            <input type="hidden" name="batchId" value={batch.id} />
            <input type="hidden" name="serialsText" value={filledSerials.join('\n')} />
            <input type="hidden" name="productId" value={effectiveProductId} />

            {!batch.product && (
              <BatchProductFallbackSelect products={availableProducts} selectedProductId={selectedProductId} onSelectProduct={setSelectedProductId} />
            )}

            <BatchSerialExistingList inventories={loadedSerials} totalExpected={batch.expectedQuantity} />
            <BatchSerialMissingInputs serialValues={missingSerials} startIndex={currentCount} onChangeSerial={handleUpdateSerial} />
            <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
              <button type="button" onClick={onClose} className="rounded border border-[var(--border-default)] px-3 py-1.5 font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors">
                Cancelar
              </button>
              <button type="submit" disabled={isPending || filledSerials.length === 0} className="rounded bg-[var(--accent-brand)] px-4 py-1.5 font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
                {isPending ? 'Gravando...' : `Dar Entrada dos Seriais (${filledSerials.length})`}
              </button>
            </div>
          </form>
        </>
      )}
    </Modal>
  );
}
