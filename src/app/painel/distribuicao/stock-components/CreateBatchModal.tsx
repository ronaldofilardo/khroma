'use client';

import { Modal } from '@/design-system/primitives/modal';
import { BatchProductCard } from './BatchProductCard';
import { CreateBatchHeaderInputs } from './CreateBatchHeaderInputs';
import { CreateBatchModalFooter } from './CreateBatchModalFooter';
import { useCreateBatchModalState } from './useCreateBatchModalState';
import type { OptionDto } from '../stock-types';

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

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      confirmOnDismiss={false}
      size="2xl"
      title="Entrada de Lote Multi-Produto"
    >
      {modal.activeMessage && (
        <div className={`mb-4 rounded border p-3 text-xs font-semibold ${
          modal.isOk ? 'border-[var(--status-active-border)] bg-[var(--status-active-surface)] text-[var(--status-active-text)]' : 'border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]'
        }`}>
          {modal.activeMessage}
        </div>
      )}

      <form action={modal.immediateFormAction} onSubmit={handleSubmit} aria-busy={modal.isPending} className="flex flex-col gap-4 text-xs">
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
            className="self-start rounded border border-dashed border-[var(--status-info-border)] px-3 py-1.5 text-xs font-semibold text-[var(--status-info-text)] hover:bg-[var(--status-info-surface)] transition-colors"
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
    </Modal>
  );
}
