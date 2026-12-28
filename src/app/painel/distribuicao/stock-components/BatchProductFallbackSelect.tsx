'use client';

import type { OptionDto } from '../stock-types';
import { Label } from '@/design-system/typography/label';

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
    <div className="flex flex-col gap-1 rounded border border-[var(--status-info-border)] bg-[var(--status-info-surface)] p-2.5">
      <Label htmlFor="batch-product-select" size="xs" weight="semibold" className="text-[var(--status-info-text)]">
        Produto/Equipamento padrão para os novos seriais (você pode ajustar por unidade abaixo):
      </Label>
      <select
        id="batch-product-select"
        value={selectedProductId}
        onChange={(event) => onSelectProduct(event.target.value)}
        className="w-full rounded border border-[var(--border-default)] bg-[var(--surface-inset)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--status-info-border)]"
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
