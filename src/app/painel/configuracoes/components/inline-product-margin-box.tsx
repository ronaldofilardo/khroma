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
            ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)] border border-[var(--status-active-border)]'
            : 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)] border border-[var(--status-danger-border)]'
        }`}
      >
        {formatMoney(margemKhroma)}
      </span>
    </div>
  );
}
