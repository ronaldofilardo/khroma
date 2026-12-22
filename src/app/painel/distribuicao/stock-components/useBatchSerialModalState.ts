'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { addSerialsToBatchAction } from '@/modules/equipment/server/batch-serial-entry-actions';
import { listBatchSerialsAction } from '@/modules/equipment/server/suporte-distribution-tab-action';
import { validateBatchSerials } from './batch-serial-validation';
import { initialStockActionState, type BatchItemDto, type OptionDto } from '../stock-types';

export type SerialSlotDraft = { readonly serialNumber: string; readonly productId: string };

const getBatchInitialCount = (batch: BatchItemDto | null): number =>
  batch ? (batch.totalCount ?? batch.inventories.length) : 0;

function resolveCandidateProducts(batch: BatchItemDto | null, products: readonly OptionDto[]): readonly OptionDto[] {
  if (!batch) return products;
  const scoped = products.filter((prod) => prod.companyId === batch.supplier.id || !prod.companyId);
  return scoped.length > 0 ? scoped : products;
}

const getDefaultProductId = (batch: BatchItemDto | null, candidates: readonly OptionDto[]): string =>
  batch?.product?.id ?? candidates[0]?.id ?? '';

const buildEmptySlots = (count: number, defaultProductId: string): SerialSlotDraft[] =>
  Array.from({ length: Math.max(0, count) }, () => ({ serialNumber: '', productId: defaultProductId }));

export function useBatchSerialModalState({
  batch, products = [], onClose, onSaved,
}: {
  readonly batch: BatchItemDto | null; readonly products?: readonly OptionDto[];
  readonly onClose: () => void; readonly onSaved?: () => void;
}) {
  const [state, formAction, isPending] = useActionState(addSerialsToBatchAction, initialStockActionState);
  const [loadedSerials, setLoadedSerials] = useState<BatchItemDto['inventories']>([]);
  const initialCount = getBatchInitialCount(batch);
  const availableProducts = resolveCandidateProducts(batch, products);
  const [selectedProductId, setSelectedProductId] = useState<string>(() => getDefaultProductId(batch, availableProducts));
  const [missingEntries, setMissingEntries] = useState<readonly SerialSlotDraft[]>(() =>
    buildEmptySlots(batch ? batch.expectedQuantity - initialCount : 0, getDefaultProductId(batch, availableProducts)),
  );
  const [clientError, setClientError] = useState<string | null>(null);
  const handledStateRef = useRef(state);
  const onSavedRef = useRef(onSaved ?? onClose);
  onSavedRef.current = onSaved ?? onClose;

  useEffect(() => {
    if (!batch) { setLoadedSerials([]); return; }
    const baseCount = getBatchInitialCount(batch);
    const defaultProd = getDefaultProductId(batch, resolveCandidateProducts(batch, products));
    setSelectedProductId(defaultProd);
    setMissingEntries(buildEmptySlots(batch.expectedQuantity - baseCount, defaultProd));
    setClientError(null);
    if (batch.inventories.length > 0 || baseCount === 0) { setLoadedSerials(batch.inventories); return; }
    let active = true;
    void listBatchSerialsAction(batch.id).then((res) => { if (active && res.ok) setLoadedSerials(res.data); });
    return () => { active = false; };
  }, [batch, products]);

  useEffect(() => {
    if (!state.ok || handledStateRef.current === state) return;
    handledStateRef.current = state;
    onSavedRef.current();
  }, [state]);

  const currentCount = loadedSerials.length || initialCount;
  const filledEntries = missingEntries
    .map((entry) => ({ serialNumber: entry.serialNumber.trim(), productId: entry.productId.trim() }))
    .filter((entry) => entry.serialNumber.length > 0);
  const handleUpdateSerial = (slotIndex: number, serialNumber: string) =>
    setMissingEntries((prev) => prev.map((entry, idx) => (idx === slotIndex ? { ...entry, serialNumber } : entry)));
  const handleUpdateSlotProduct = (slotIndex: number, productId: string) =>
    setMissingEntries((prev) => prev.map((entry, idx) => (idx === slotIndex ? { ...entry, productId } : entry)));
  const handleChangeDefaultProduct = (productId: string) => {
    setSelectedProductId(productId);
    setMissingEntries((prev) => prev.map((entry) => (entry.serialNumber.trim().length === 0 ? { ...entry, productId } : entry)));
  };
  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    if (filledEntries.some((entry) => !entry.productId)) {
      event.preventDefault();
      setClientError('Selecione o produto/equipamento para cada número de série preenchido.');
      return;
    }
    const validationError = validateBatchSerials({
      filledSerials: filledEntries.map((entry) => entry.serialNumber),
      existingSerials: loadedSerials.map((inv) => inv.serialNumber),
    });
    if (validationError) { event.preventDefault(); setClientError(validationError); return; }
    setClientError(null);
  };

  return {
    formAction, isPending, isOk: state.ok, activeMessage: clientError || state.message,
    availableProducts, selectedProductId, handleChangeDefaultProduct,
    missingEntries, filledEntries, currentCount, loadedSerials,
    handleUpdateSerial, handleUpdateSlotProduct, handleSubmit,
  };
}
