'use client';

import { useActionState, useEffect, useState } from 'react';
import { addSerialsToBatchAction } from '@/modules/equipment/server/batch-serial-entry-actions';
import { validateBatchSerials } from './batch-serial-validation';
import { initialStockActionState, type BatchItemDto, type OptionDto } from '../stock-types';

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
  const remaining = batch ? Math.max(0, batch.expectedQuantity - batch.inventories.length) : 0;
  const [missingSerials, setMissingSerials] = useState<readonly string[]>(() => Array.from({ length: remaining }, () => ''));
  const [clientError, setClientError] = useState<string | null>(null);

  const availableProducts = batch
    ? products.filter((prod) => prod.companyId === batch.supplier.id || !prod.companyId)
    : products;
  const [selectedProductId, setSelectedProductId] = useState<string>(batch?.product?.id ?? availableProducts[0]?.id ?? '');

  useEffect(() => {
    if (batch) {
      setMissingSerials(Array.from({ length: Math.max(0, batch.expectedQuantity - batch.inventories.length) }, () => ''));
      const fallbackProducts = products.filter((product) => product.companyId === batch.supplier.id || !product.companyId);
      setSelectedProductId(batch.product?.id ?? fallbackProducts[0]?.id ?? '');
      setClientError(null);
    }
  }, [batch, products]);

  useEffect(() => {
    if (state.ok) onClose();
  }, [state.ok, onClose]);

  const currentCount = batch?.inventories.length ?? 0;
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
    const existingSerials = batch?.inventories.map((inv) => inv.serialNumber) ?? [];
    const error = validateBatchSerials({ filledSerials, existingSerials });
    if (error) {
      event.preventDefault();
      setClientError(error);
      return;
    }
    setClientError(null);
  };

  return {
    formAction,
    isPending,
    isOk: state.ok,
    activeMessage: clientError || state.message,
    availableProducts,
    selectedProductId,
    setSelectedProductId,
    effectiveProductId,
    missingSerials,
    filledSerials,
    currentCount,
    handleUpdateSerial,
    handleSubmit,
  };
}
