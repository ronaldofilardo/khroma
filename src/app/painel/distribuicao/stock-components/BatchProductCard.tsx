'use client';

import type { OptionDto } from '../stock-types';
import { BatchSerialInputsGrid } from './BatchSerialInputsGrid';

export type ProductBatchDraft = {
  readonly productId: string;
  readonly quantity: number;
  readonly serialNumbers: readonly string[];
};

type CardProps = {
  readonly entryIndex: number;
  readonly entry: ProductBatchDraft;
  readonly products: readonly OptionDto[];
  readonly duplicateSet: ReadonlySet<string>;
  readonly onUpdateProduct: (productId: string) => void;
  readonly onUpdateQuantity: (quantity: number) => void;
  readonly onUpdateSerial: (serialIndex: number, serialValue: string) => void;
  readonly onRemove: () => void;
  readonly canRemove: boolean;
};

export function BatchProductCard({
  entryIndex, entry, products, duplicateSet, onUpdateProduct, onUpdateQuantity, onUpdateSerial, onRemove, canRemove,
}: CardProps) {
  return (
    <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] p-3.5 flex flex-col gap-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
        <div className="flex flex-1 items-center gap-2">
          <span className="font-bold text-[var(--text-primary)] text-xs">Produto #{entryIndex + 1}:</span>
          <select
            value={entry.productId}
            onChange={(event) => onUpdateProduct(event.target.value)}
            required
            className="flex-1 rounded border border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--text-primary)] p-1.5 text-xs focus:border-[var(--status-info-border)] focus:outline-none"
          >
            <option value="">
              {products.length === 0
                ? 'Nenhum hardware deste fornecedor'
                : 'Selecione o produto de hardware...'}
            </option>
            {products.map((prod) => (
              <option key={prod.id} value={prod.id}>{prod.code} — {prod.name}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor={`qty-${entryIndex}`} className="text-xs font-semibold text-[var(--text-primary)]">Qtd:</label>
          <input
            id={`qty-${entryIndex}`}
            type="number"
            min={1}
            max={100}
            value={entry.quantity}
            onChange={(event) => onUpdateQuantity(Math.max(1, Number(event.target.value) || 1))}
            className="w-16 rounded border border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--text-primary)] p-1.5 text-xs font-semibold text-center focus:border-[var(--status-info-border)] focus:outline-none"
          />
          {canRemove && (
            <button type="button" onClick={onRemove} className="text-xs text-[var(--status-danger-text)] hover:text-[var(--status-danger-text)] font-semibold px-1">
              Remover
            </button>
          )}
        </div>
      </div>

      <BatchSerialInputsGrid
        entryIndex={entryIndex}
        serialNumbers={entry.serialNumbers}
        duplicateSet={duplicateSet}
        onUpdateSerial={onUpdateSerial}
      />
    </div>
  );
}
