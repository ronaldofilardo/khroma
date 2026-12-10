'use client';

import { BatchProductCard } from './BatchProductCard';
import { CreateBatchHeaderInputs } from './CreateBatchHeaderInputs';
import { CreateBatchModalFooter } from './CreateBatchModalFooter';
import { useCreateBatchModalState } from './useCreateBatchModalState';
import type { OptionDto } from '../types';

export function CreateBatchModal({
  isOpen,
  onClose,
  suppliers,
  products,
}: {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly suppliers: readonly OptionDto[];
  readonly products: readonly OptionDto[];
}) {
  const modal = useCreateBatchModalState({ suppliers, products, onClose });

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    if (modal.hasDuplicates) event.preventDefault();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-3xl rounded-lg border border-[var(--border-default)] bg-[var(--surface-overlay)] p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="mb-4 flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <h2 className="text-base font-bold text-[var(--text-primary)]">📦 Entrada de Lote Multi-Produto</h2>
          <button type="button" onClick={onClose} aria-label="Fechar modal" className="text-[var(--text-muted)] hover:text-[var(--text-primary)]">✕</button>
        </div>

        {modal.activeMessage && (
          <div className={`mb-4 rounded border p-3 text-xs font-semibold ${
            modal.isOk ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400' : 'border-red-500/30 bg-red-500/10 text-red-400'
          }`}>
            {modal.activeMessage}
          </div>
        )}

        <form action={modal.immediateFormAction} onSubmit={handleSubmit} className="flex flex-col gap-4 text-xs">
          <input type="hidden" name="productEntriesJson" value={JSON.stringify(modal.draft.entries)} />
          <CreateBatchHeaderInputs
            suppliers={suppliers}
            selectedSupplierId={modal.selectedSupplierId}
            onSupplierChange={modal.setSelectedSupplierId}
          />
          <div className="flex flex-col gap-3">
            {modal.draft.entries.map((entry, index) => (
              <BatchProductCard
                key={`entry-${index}`}
                entryIndex={index}
                entry={entry}
                products={modal.availableProducts}
                duplicateSet={modal.duplicateSet}
                onUpdateProduct={(productId) => modal.draft.updateProduct(index, productId)}
                onUpdateQuantity={(quantity) => modal.draft.updateQuantity(index, quantity)}
                onUpdateSerial={(slotIndex, serialVal) => modal.draft.updateSerial(index, slotIndex, serialVal)}
                onRemove={() => modal.draft.removeProduct(index)}
                canRemove={modal.draft.entries.length > 1}
              />
            ))}
            <button
              type="button"
              onClick={() => modal.draft.addProduct(modal.availableProducts[0]?.id ?? '')}
              className="self-start rounded border border-dashed border-indigo-400/60 px-3 py-1.5 text-xs font-semibold text-indigo-400 hover:bg-indigo-500/10 transition-colors"
            >
              + Adicionar Outro Produto a este Lote
            </button>
          </div>
          <CreateBatchModalFooter
            isPending={modal.isPending}
            canSaveOpenBatch={modal.canSaveOpenBatch}
            hasDuplicates={modal.hasDuplicates}
            onClose={onClose}
            openBatchAction={modal.openFormAction}
          />
        </form>
      </div>
    </div>
  );
}
