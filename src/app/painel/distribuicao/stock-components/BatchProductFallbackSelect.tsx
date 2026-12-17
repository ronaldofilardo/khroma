'use client';

import type { OptionDto } from '../stock-types';

type FallbackSelectProps = {
  readonly products: readonly OptionDto[];
  readonly selectedProductId: string;
  readonly onSelectProduct: (productId: string) => void;
};

export function BatchProductFallbackSelect({
  products,
  selectedProductId,
  onSelectProduct,
}: FallbackSelectProps) {
  return (
    <div className="flex flex-col gap-1 rounded border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] p-2.5">
      <label htmlFor="batch-product-select" className="text-[11px] font-semibold text-[var(--status-pending-text)]">
        Lote sem produto associado. Selecione o produto deste lote:
      </label>
      <select
        id="batch-product-select"
        value={selectedProductId}
        onChange={(event) => onSelectProduct(event.target.value)}
        required
        className="w-full rounded border border-[var(--border-default)] bg-[var(--surface-inset)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--status-info-border)] focus:outline-none"
      >
        <option value="">Selecione o produto de hardware...</option>
        {products.map((prod) => (
          <option key={prod.id} value={prod.id} className="bg-[var(--surface-card)] text-[var(--text-primary)]">
            {prod.code ? `${prod.code} — ` : ''}{prod.name}
          </option>
        ))}
      </select>
    </div>
  );
}
