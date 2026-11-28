'use client';

import { useActionState, useEffect, useState } from 'react';
import { createBatchAction } from '@/modules/equipment/server/stock-actions';
import { createOpenBatchAction } from '@/modules/equipment/server/open-batch-actions';
import { BatchProductCard } from './BatchProductCard';
import { CreateBatchHeaderInputs } from './CreateBatchHeaderInputs';
import { CreateBatchModalFooter } from './CreateBatchModalFooter';
import { findDuplicateSerial, useBatchDraft } from './useBatchDraft';
import { initialStockActionState, type OptionDto } from '../types';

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
  const [immediateState, immediateFormAction, isImmediatePending] = useActionState(createBatchAction, initialStockActionState);
  const [openState, openFormAction, isOpenPending] = useActionState(createOpenBatchAction, initialStockActionState);
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>(suppliers[0]?.id ?? '');
  const availableProducts = selectedSupplierId
    ? products.filter((prod) => prod.companyId === selectedSupplierId || !prod.companyId)
    : products;
  const { entries, updateProduct, updateQuantity, updateSerial, addProduct, removeProduct } =
    useBatchDraft(availableProducts[0]?.id ?? '');
  const [clientError, setClientError] = useState<string | null>(null);

  const canSaveOpenBatch = entries.some((entry) => entry.serialNumbers.some((serial) => !serial.trim()));

  useEffect(() => {
    if (immediateState.ok || openState.ok) onClose();
  }, [immediateState.ok, openState.ok, onClose]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    const duplicate = findDuplicateSerial(entries);
    if (duplicate) {
      event.preventDefault();
      setClientError(`Número de série duplicado no lote: ${duplicate}`);
      return;
    }
    setClientError(null);
  };

  if (!isOpen) return null;
  const activeMessage = clientError || immediateState.message || openState.message;
  const isOk = immediateState.ok || openState.ok;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-3xl rounded-lg border border-[var(--border-default)] bg-[var(--surface-overlay)] p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="mb-4 flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <h2 className="text-base font-bold text-[var(--text-primary)]">📦 Entrada de Lote Multi-Produto</h2>
          <button type="button" onClick={onClose} className="text-[var(--text-muted)] hover:text-[var(--text-primary)]">✕</button>
        </div>
        {activeMessage && (
          <div className={`mb-4 rounded border p-3 text-xs font-semibold ${
            isOk ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400' : 'border-red-500/30 bg-red-500/10 text-red-400'
          }`}>
            {activeMessage}
          </div>
        )}
        <form action={immediateFormAction} onSubmit={handleSubmit} className="flex flex-col gap-4 text-xs">
          <input type="hidden" name="productEntriesJson" value={JSON.stringify(entries)} />
          <CreateBatchHeaderInputs
            suppliers={suppliers}
            selectedSupplierId={selectedSupplierId}
            onSupplierChange={setSelectedSupplierId}
          />
          <div className="flex flex-col gap-3">
            {entries.map((entry, index) => (
              <BatchProductCard
                key={`entry-${index}`}
                entryIndex={index}
                entry={entry}
                products={availableProducts}
                onUpdateProduct={(productId) => updateProduct(index, productId)}
                onUpdateQuantity={(quantity) => updateQuantity(index, quantity)}
                onUpdateSerial={(slotIndex, serialVal) => updateSerial(index, slotIndex, serialVal)}
                onRemove={() => removeProduct(index)}
                canRemove={entries.length > 1}
              />
            ))}
            <button
              type="button"
              onClick={() => addProduct(availableProducts[0]?.id ?? '')}
              className="self-start rounded border border-dashed border-indigo-400/60 px-3 py-1.5 text-xs font-semibold text-indigo-400 hover:bg-indigo-500/10 transition-colors"
            >
              + Adicionar Outro Produto a este Lote
            </button>
          </div>
          <CreateBatchModalFooter
            isPending={isImmediatePending || isOpenPending}
            canSaveOpenBatch={canSaveOpenBatch}
            onClose={onClose}
            openBatchAction={openFormAction}
          />
        </form>
      </div>
    </div>
  );
}
