'use client';

import { formatMoney } from '@/lib/format';

export function ProductRepassesSummary({
  priceAmount,
  totalRepasses,
}: {
  readonly priceAmount: number;
  readonly totalRepasses: number;
}) {
  const saldoSuporte = priceAmount - totalRepasses;
  const isExceeded = totalRepasses > priceAmount;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded bg-[var(--status-info-surface)] px-2 py-1 font-semibold text-[var(--status-info-text)] border border-[var(--status-info-border)]">
          Preço da Licença: {formatMoney(priceAmount)}
        </span>
        <span className="rounded bg-[var(--surface-subtle)] px-2 py-1 font-semibold text-[var(--color-text-primary)] border border-[var(--border-default)]">
          Repasses Fixos: {formatMoney(totalRepasses)}
        </span>
        <span
          className={`rounded px-2 py-1 font-bold border ${
            saldoSuporte >= 0
              ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)] border-[var(--status-active-border)]'
              : 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)] border-[var(--status-danger-border)]'
          }`}
        >
          Margem Residual Khroma: {formatMoney(saldoSuporte)}
        </span>
      </div>

      {isExceeded && (
        <div className="rounded bg-[var(--status-danger-surface)] border border-[var(--status-danger-border)] px-3 py-1.5 text-xs font-semibold text-[var(--status-danger-text)]">
          Aviso: A soma dos repasses fixos ({formatMoney(totalRepasses)}) excede o preço da licença (
          {formatMoney(priceAmount)}).
        </div>
      )}
    </div>
  );
}
