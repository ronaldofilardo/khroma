'use client';

import type { FC } from 'react';
import { formatMoney } from '@/app/painel/consumidores/utils/formatters';

export interface ActivationPriceRow {
  readonly label: string;
  readonly amount: number | null;
  readonly detail: string;
}

interface ActivationPriceSummaryProps {
  readonly dueNow: number | null;
  readonly dueLabel: string;
  readonly rows: readonly ActivationPriceRow[];
  readonly notice: string;
}

function formatAmount(amount: number | null): string {
  return amount === null ? 'A definir' : formatMoney(amount);
}

/** Resumo de valores Khroma (sem coluna de recorrência), com total em destaque. */
export const ActivationPriceSummary: FC<ActivationPriceSummaryProps> = ({
  dueNow,
  dueLabel,
  rows,
  notice,
}) => (
  <aside
    aria-live="polite"
    aria-label="Resumo de cobrança"
    className="flex h-full min-w-0 flex-col justify-between gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--surface-card)] p-4"
  >
    <div className="flex min-w-0 flex-col gap-3">
      <header className="flex flex-col gap-1">
        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--text-secondary)]">
          Resumo de valores
        </span>
        <span className="text-xs text-[var(--text-secondary)]">{dueLabel}</span>
        <strong className="text-3xl font-bold leading-tight tracking-tight tabular-nums text-[var(--status-pending-text)]">
          {formatAmount(dueNow)}
        </strong>
      </header>

      <dl className="flex flex-col divide-y divide-[var(--border-default)] border-y border-[var(--border-default)]">
        {rows.map((row) => (
          <div key={row.label} className="flex items-start justify-between gap-3 py-2">
            <div className="flex min-w-0 flex-col gap-0.5">
              <dt className="text-xs font-medium text-[var(--text-primary)]">{row.label}</dt>
              <dd className="text-[11px] leading-snug text-[var(--text-secondary)]">{row.detail}</dd>
            </div>
            <span className="shrink-0 text-xs font-semibold tabular-nums text-[var(--text-primary)]">
              {formatAmount(row.amount)}
            </span>
          </div>
        ))}
      </dl>
    </div>

    {notice && (
      <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">{notice}</p>
    )}
  </aside>
);
