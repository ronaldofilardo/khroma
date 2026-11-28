'use client';

import type { OptionDto } from '../types';

export type ProductBatchDraft = {
  readonly productId: string;
  readonly quantity: number;
  readonly serialNumbers: readonly string[];
};

type CardProps = {
  readonly entryIndex: number;
  readonly entry: ProductBatchDraft;
  readonly products: readonly OptionDto[];
  readonly onUpdateProduct: (productId: string) => void;
  readonly onUpdateQuantity: (quantity: number) => void;
  readonly onUpdateSerial: (serialIndex: number, serialValue: string) => void;
  readonly onRemove: () => void;
  readonly canRemove: boolean;
};

export function BatchProductCard({
  entryIndex, entry, products, onUpdateProduct, onUpdateQuantity, onUpdateSerial, onRemove, canRemove,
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
            className="flex-1 rounded border border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--text-primary)] p-1.5 text-xs focus:border-indigo-500 focus:outline-none"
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
            className="w-16 rounded border border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--text-primary)] p-1.5 text-xs font-semibold text-center focus:border-indigo-500 focus:outline-none"
          />
          {canRemove && (
            <button type="button" onClick={onRemove} className="text-xs text-red-500 hover:text-red-400 font-semibold px-1">
              Remover
            </button>
          )}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
            Números de Série ({entry.serialNumbers.length} unidades previstas):
          </span>
          <span className="text-[10px] text-[var(--text-muted)]">Campos em branco ficam pendentes</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-40 overflow-y-auto p-1.5 border border-[var(--border-subtle)] rounded bg-[var(--surface-card)]">
          {entry.serialNumbers.map((serial, serialIndex) => {
            const isBlank = !serial.trim();
            return (
              <input
                key={`serial-${entryIndex}-${serialIndex}`}
                type="text"
                value={serial}
                placeholder={`S/N #${serialIndex + 1}`}
                onChange={(event) => onUpdateSerial(serialIndex, event.target.value)}
                className={`w-full rounded border px-2 py-1 text-xs font-mono font-medium transition-colors focus:outline-none ${
                  isBlank
                    ? 'border-[var(--border-default)] bg-[var(--surface-inset)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-indigo-500'
                    : 'border-emerald-500/60 bg-emerald-500/10 text-emerald-300 font-bold focus:border-emerald-500'
                }`}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
