'use client';

import { formatMoney } from '@/lib/format';

export function InlineProductMarginBox({
  price,
  totalDeducoes,
  margemKhroma,
}: {
  readonly price: number;
  readonly totalDeducoes: number;
  readonly margemKhroma: number;
}) {
  return (
    <div className="rounded border border-[var(--border-default)] bg-[var(--surface-card)] p-2.5 flex justify-between items-center text-xs">
      <div className="flex flex-col">
        <span className="font-semibold text-[var(--text-primary)]">Margem Residual Khroma (Estimada):</span>
        <span className="text-[10px] text-[var(--text-secondary)]">
          Preço ({formatMoney(price)}) - Deduções ({formatMoney(totalDeducoes)})
        </span>
      </div>
      <span
        className={`font-mono text-xs font-bold px-2 py-0.5 rounded ${
          margemKhroma >= 0
            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
            : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
        }`}
      >
        {formatMoney(margemKhroma)}
      </span>
    </div>
  );
}
