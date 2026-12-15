'use client';

import { formatMoney } from '@/lib/format';
import type { TermPricesMap } from '@/modules/catalog/domain/contract-term-rules';
import type { PriceDto } from '@/app/painel/configuracoes/dto';

function SecondaryTermBadges({ price36, price48 }: { readonly price36: number | null; readonly price48: number | null }) {
  if (price36 === null && price48 === null) return null;
  return (
    <div className="flex flex-wrap gap-1 text-[10px] font-medium text-[var(--color-text-secondary)] tabular-nums">
      {price36 !== null && (
        <span className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-1.5 py-0.5">
          36m: {formatMoney(price36)}
        </span>
      )}
      {price48 !== null && (
        <span className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-1.5 py-0.5">
          48m: {formatMoney(price48)}
        </span>
      )}
    </div>
  );
}

export function ProductTermPriceCell({
  currentPrice,
  pricesByTerm,
}: {
  readonly currentPrice?: PriceDto;
  readonly pricesByTerm?: TermPricesMap;
}) {
  const price24 = pricesByTerm?.[24] ?? currentPrice?.amount ?? null;
  const price36 = pricesByTerm?.[36] ?? null;
  const price48 = pricesByTerm?.[48] ?? null;
  const hasAny = price24 !== null || price36 !== null || price48 !== null;

  if (!hasAny) {
    return (
      <td className="py-3 px-3">
        <span className="rounded bg-[var(--status-pending-surface)] border border-[var(--status-pending-border)] px-1.5 py-0.5 text-[11px] text-[var(--status-pending-text)]">
          Sem preço vigente
        </span>
      </td>
    );
  }

  return (
    <td className="py-3 px-3">
      <div className="flex flex-col gap-1">
        {price24 !== null && (
          <span className="rounded bg-[var(--status-active-surface)] border border-[var(--status-active-border)] px-2 py-0.5 font-bold text-[var(--status-active-text)] text-xs self-start tabular-nums">
            24m: {formatMoney(price24)}
          </span>
        )}
        <SecondaryTermBadges price36={price36} price48={price48} />
      </div>
    </td>
  );
}
