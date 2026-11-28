'use client';

import type { OptionDto } from '../types';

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
    <div className="flex flex-col gap-1 rounded border border-amber-500/40 bg-amber-500/10 p-2.5">
      <label htmlFor="batch-product-select" className="text-[11px] font-semibold text-amber-300">
        Lote sem produto associado. Selecione o produto deste lote:
      </label>
      <select
        id="batch-product-select"
        value={selectedProductId}
        onChange={(event) => onSelectProduct(event.target.value)}
        required
        className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 [color-scheme:dark] focus:border-indigo-500 focus:outline-none"
      >
        <option value="">Selecione o produto de hardware...</option>
        {products.map((prod) => (
          <option key={prod.id} value={prod.id} className="bg-slate-900 text-slate-100">
            {prod.code ? `${prod.code} — ` : ''}{prod.name}
          </option>
        ))}
      </select>
    </div>
  );
}
