'use client';

import { useActionState, useEffect, useState } from 'react';
import { addSerialsToBatchAction } from '@/modules/equipment/server/batch-serial-entry-actions';
import { listBatchSerialsAction } from '@/modules/equipment/server/suporte-distribution-tab-action';
import { validateBatchSerials } from './batch-serial-validation';
import { initialStockActionState, type BatchItemDto, type OptionDto } from '../stock-types';

function getBatchInitialCount(batch: BatchItemDto | null): number {
  return batch ? (batch.totalCount ?? batch.inventories.length) : 0;
}

function getFallbackProductId(batch: BatchItemDto | null, products: readonly OptionDto[]): string {
  const candidates = batch ? products.filter((prod) => prod.companyId === batch.supplier.id || !prod.companyId) : products;
  return batch?.product?.id ?? candidates[0]?.id ?? '';
}

export function useBatchSerialModalState({
  batch,
  products = [],
  onClose,
}: {
  readonly batch: BatchItemDto | null;
  readonly products?: readonly OptionDto[];
  readonly onClose: () => void;
}) {
  const [state, formAction, isPending] = useActionState(addSerialsToBatchAction, initialStockActionState);
  const [loadedSerials, setLoadedSerials] = useState<BatchItemDto['inventories']>([]);
  const initialCount = getBatchInitialCount(batch);
  const [missingSerials, setMissingSerials] = useState<readonly string[]>(() =>
    Array.from({ length: batch ? Math.max(0, batch.expectedQuantity - initialCount) : 0 }, () => ''),
  );
  const [clientError, setClientError] = useState<string | null>(null);
  const availableProducts = batch
    ? products.filter((prod) => prod.companyId === batch.supplier.id || !prod.companyId)
    : products;
  const [selectedProductId, setSelectedProductId] = useState<string>(() => getFallbackProductId(batch, products));

  useEffect(() => {
    if (!batch) { setLoadedSerials([]); return; }
    const baseCount = getBatchInitialCount(batch);
    setMissingSerials(Array.from({ length: Math.max(0, batch.expectedQuantity - baseCount) }, () => ''));
    setSelectedProductId(getFallbackProductId(batch, products));
    setClientError(null);
    if (batch.inventories.length > 0 || baseCount === 0) { setLoadedSerials(batch.inventories); return; }
    let active = true;
    void listBatchSerialsAction(batch.id).then((res) => { if (active && res.ok) setLoadedSerials(res.data); });
    return () => { active = false; };
  }, [batch, products]);

  useEffect(() => {
    if (state.ok) onClose();
  }, [state.ok, onClose]);

  const currentCount = loadedSerials.length || initialCount;
  const filledSerials = missingSerials.filter((serial) => serial.trim().length > 0);
  const effectiveProductId = batch?.product?.id ?? selectedProductId;

  const handleUpdateSerial = (slotIndex: number, serialValue: string) => {
    setMissingSerials((prev) => prev.map((current, index) => (index === slotIndex ? serialValue : current)));
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    if (!effectiveProductId) {
      event.preventDefault();
      setClientError('Selecione o produto de hardware para este lote.');
      return;
    }
    const error = validateBatchSerials({ filledSerials, existingSerials: loadedSerials.map((inv) => inv.serialNumber) });
    if (error) { event.preventDefault(); setClientError(error); return; }
    setClientError(null);
  };

  return {
    formAction, isPending, isOk: state.ok, activeMessage: clientError || state.message,
    availableProducts, selectedProductId, setSelectedProductId, effectiveProductId,
    missingSerials, filledSerials, currentCount, loadedSerials, handleUpdateSerial, handleSubmit,
  };
}
