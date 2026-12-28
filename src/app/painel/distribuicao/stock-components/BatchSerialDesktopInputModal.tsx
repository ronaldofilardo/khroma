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
  onSaved,
}: {
  readonly batch: BatchItemDto | null;
  readonly products?: readonly OptionDto[];
  readonly onClose: () => void;
  readonly onSaved?: () => void;
}) {
  const modal = useBatchSerialModalState({ batch, products, onClose, onSaved });

  return (
    <Modal
      isOpen={batch !== null}
      onClose={onClose}
      confirmOnDismiss={false}
      size="lg"
      title={`Inserir Seriais — Lote ${batch?.code ?? ''}`}
      description={batch ? `${batch.supplier.name} • ${batch.product?.name ?? 'Hardware'} (${modal.currentCount} de ${batch.expectedQuantity} conferidos)` : undefined}
    >
      {batch && (
        <>
          {modal.activeMessage && (
            <div className={`mb-4 rounded border p-3 text-xs font-semibold ${
              modal.isOk ? 'border-[var(--status-active-border)] bg-[var(--status-active-surface)] text-[var(--status-active-text)]' : 'border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]'
            }`}>{modal.activeMessage}</div>
          )}

          <form action={modal.formAction} onSubmit={modal.handleSubmit} className="flex flex-col gap-3.5 text-xs">
            <input type="hidden" name="batchId" value={batch.id} />
            <input type="hidden" name="serialEntriesJson" value={JSON.stringify(modal.filledEntries)} />

            <BatchProductFallbackSelect
              products={modal.availableProducts}
              selectedProductId={modal.selectedProductId}
              onSelectProduct={modal.handleChangeDefaultProduct}
            />

            <BatchSerialExistingList inventories={modal.loadedSerials} totalExpected={batch.expectedQuantity} />
            <BatchSerialMissingInputs
              entries={modal.missingEntries}
              products={modal.availableProducts}
              startIndex={modal.currentCount}
              onChangeSerial={modal.handleUpdateSerial}
              onChangeProduct={modal.handleUpdateSlotProduct}
            />
            <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
              <button type="button" onClick={onClose} className="rounded border border-[var(--border-default)] px-3 py-1.5 font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors">
                Cancelar
              </button>
              <button type="submit" disabled={modal.isPending || modal.filledEntries.length === 0} aria-busy={modal.isPending} className="rounded bg-[var(--accent-brand)] px-4 py-1.5 font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
                {modal.isPending ? 'Gravando…' : `Dar Entrada dos Seriais (${modal.filledEntries.length})`}
              </button>
            </div>
          </form>
        </>
      )}
    </Modal>
  );
}
