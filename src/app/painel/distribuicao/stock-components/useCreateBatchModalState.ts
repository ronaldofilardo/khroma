'use client';

import { useActionState, useEffect, useMemo, useState } from 'react';
import { createBatchAction } from '@/modules/equipment/server/stock-actions';
import { createOpenBatchAction } from '@/modules/equipment/server/open-batch-actions';
import { findDuplicateSerialEntries } from '@/modules/equipment/domain/batch-serial-dedup-rules';
import { useBatchDraft } from './useBatchDraft';
import { initialStockActionState, type OptionDto } from '../stock-types';

export function useCreateBatchModalState({
  suppliers,
  products,
  onClose,
}: {
  readonly suppliers: readonly OptionDto[];
  readonly products: readonly OptionDto[];
  readonly onClose: () => void;
}) {
  const [immediateState, immediateFormAction, isImmediatePending] = useActionState(createBatchAction, initialStockActionState);
  const [openState, openFormAction, isOpenPending] = useActionState(createOpenBatchAction, initialStockActionState);
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>(suppliers[0]?.id ?? '');
  const availableProducts = useMemo(
    () => (selectedSupplierId ? products.filter((prod) => prod.companyId === selectedSupplierId || !prod.companyId) : products),
    [selectedSupplierId, products],
  );
  const draft = useBatchDraft(availableProducts[0]?.id ?? '');

  const { duplicates: duplicateSerials, duplicateSet } = useMemo(
    () => findDuplicateSerialEntries(draft.entries.map((entry) => entry.serialNumbers)),
    [draft.entries],
  );
  const hasDuplicates = duplicateSerials.length > 0;
  const canSaveOpenBatch = draft.entries.some((entry) => entry.serialNumbers.some((serial) => !serial.trim()));

  useEffect(() => {
    if (immediateState.ok || openState.ok) onClose();
  }, [immediateState.ok, openState.ok, onClose]);

  const duplicateBanner = hasDuplicates
    ? `Números de série duplicados no lote (${duplicateSerials.length}): ${duplicateSerials.join(', ')}`
    : null;
  const activeMessage = duplicateBanner || immediateState.message || openState.message;

  return {
    immediateFormAction,
    openFormAction,
    isPending: isImmediatePending || isOpenPending,
    selectedSupplierId,
    setSelectedSupplierId,
    availableProducts,
    draft,
    duplicateSet,
    hasDuplicates,
    canSaveOpenBatch,
    activeMessage,
    isOk: !hasDuplicates && (immediateState.ok || openState.ok),
  };
}
