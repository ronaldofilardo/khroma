import { useState } from 'react';
import type { ProductBatchDraft } from './BatchProductCard';

export function findDuplicateSerial(entries: readonly ProductBatchDraft[]): string | null {
  const seen = new Set<string>();
  for (const record of entries) {
    for (const raw of record.serialNumbers) {
      const serial = raw.trim();
      if (serial) {
        if (seen.has(serial)) return serial;
        seen.add(serial);
      }
    }
  }
  return null;
}

export function useBatchDraft(initialProductId: string) {
  const [entries, setEntries] = useState<readonly ProductBatchDraft[]>([
    { productId: initialProductId, quantity: 1, serialNumbers: [''] },
  ]);

  const updateProduct = (targetIndex: number, productId: string) => {
    setEntries((prev) => prev.map((record, index) => (index === targetIndex ? { ...record, productId } : record)));
  };

  const updateQuantity = (targetIndex: number, quantity: number) => {
    setEntries((prev) =>
      prev.map((record, index) => {
        if (index !== targetIndex) return record;
        const serials = Array.from({ length: quantity }, (_, slotIndex) => record.serialNumbers[slotIndex] ?? '');
        return { ...record, quantity, serialNumbers: serials };
      }),
    );
  };

  const updateSerial = (targetProductIndex: number, targetSerialIndex: number, serialValue: string) => {
    setEntries((prev) =>
      prev.map((record, index) => {
        if (index !== targetProductIndex) return record;
        const serials = record.serialNumbers.map((serial, slotIndex) =>
          slotIndex === targetSerialIndex ? serialValue : serial,
        );
        return { ...record, serialNumbers: serials };
      }),
    );
  };

  const addProduct = (productId: string) => {
    setEntries((prev) => [...prev, { productId, quantity: 1, serialNumbers: [''] }]);
  };

  const removeProduct = (targetIndex: number) => {
    setEntries((prev) => prev.filter((_, index) => index !== targetIndex));
  };

  return { entries, updateProduct, updateQuantity, updateSerial, addProduct, removeProduct };
}
