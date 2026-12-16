'use client';

import { formatMoney } from '@/lib/format';
import type { ProductDto } from '@/app/painel/configuracoes/dto';
import { parseDecimalStringToNumber } from './use-product-create-state';
import type { ComodatoDraftRow } from './use-comodato-price-version-state';

const TERM_COLUMNS = [
  { key: 'price24', label: '24 meses (R$)' },
  { key: 'price36', label: '36 meses (R$)' },
  { key: 'price48', label: '48 meses (R$)' },
] as const;

export function ComodatoPriceVersionRow({
  product,
  row,
  fixedRepass,
  changed,
  onUpdateCell,
}: {
  readonly product: ProductDto;
  readonly row?: ComodatoDraftRow;
  readonly fixedRepass: number;
  readonly changed: boolean;
  readonly onUpdateCell: (productId: string, field: 'price24' | 'price36' | 'price48', raw: string) => void;
}) {
  const filledPrices = [row?.price24, row?.price36, row?.price48]
    .filter((raw): raw is string => Boolean(raw && raw.trim() !== ''))
    .map(parseDecimalStringToNumber);
  const minDraft = filledPrices.length > 0 ? Math.min(...filledPrices) : Number.POSITIVE_INFINITY;
  const belowFixed = Number.isFinite(minDraft) && fixedRepass > 0 && minDraft < fixedRepass;

  return (
    <tr className={changed ? 'bg-[var(--status-pending-surface)]/40' : ''}>
      <td className="py-2 px-3 font-mono font-semibold text-[var(--color-text-primary)] whitespace-nowrap">
        {product.code}
      </td>
      <td className="py-2 px-3">
        <div className="flex flex-col gap-0.5">
          <span className="font-semibold text-[var(--color-text-primary)]">{product.name}</span>
          <div className="flex flex-wrap gap-1.5 text-[10px]">
            {!product.hasCurrentPrice && (
              <span className="rounded bg-[var(--status-pending-surface)] px-1.5 py-0.5 font-semibold text-[var(--status-pending-text)]">
                Sem comodato
              </span>
            )}
            {changed && (
              <span className="rounded bg-[var(--color-primary)]/10 px-1.5 py-0.5 font-semibold text-[var(--color-primary)]">
                Alterado
              </span>
            )}
            {belowFixed && (
              <span className="rounded bg-[var(--status-danger-surface)] px-1.5 py-0.5 font-semibold text-[var(--status-danger-text)]">
                Abaixo dos repasses fixos
              </span>
            )}
          </div>
        </div>
      </td>
      <td className="py-2 px-3 text-right font-mono text-[var(--color-text-secondary)] whitespace-nowrap">
        {formatMoney(fixedRepass)}
      </td>
      {TERM_COLUMNS.map((col) => (
        <td key={col.key} className="py-2 px-2">
          <input
            type="text"
            inputMode="decimal"
            aria-label={`${product.code} ${col.label}`}
            value={row?.[col.key] ?? ''}
            onChange={(event) => onUpdateCell(product.id, col.key, event.target.value)}
            placeholder="0,00"
            className="w-24 rounded border border-[var(--border-default)] bg-[var(--color-surface)] px-2 py-1 text-right font-mono font-semibold text-[var(--color-text-primary)] focus:border-[var(--color-primary)] focus:outline-none"
          />
        </td>
      ))}
    </tr>
  );
}
