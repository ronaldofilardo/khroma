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

/** Resumo de valores Khroma com fontes legíveis e listagem sucinta de itens. */
export const ActivationPriceSummary: FC<ActivationPriceSummaryProps> = ({
  dueNow,
  dueLabel,
  rows,
  notice,
}) => (
  <aside
    aria-live="polite"
    aria-label="Resumo de cobrança"
    className="flex h-full min-w-0 flex-col justify-between gap-4 rounded-xl border border-[var(--border-default)] bg-[var(--surface-card)] p-5"
  >
    <div className="flex min-w-0 flex-col gap-3.5">
      <header className="flex flex-col gap-1">
        <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--text-secondary)]">
          Resumo de valores — Custo Khroma
        </span>
        <span className="text-sm text-[var(--text-secondary)]">{dueLabel}</span>
        <div className="flex items-baseline gap-1.5">
          <strong className="text-4xl font-extrabold leading-tight tracking-tight tabular-nums text-[var(--status-pending-text)]">
            {formatAmount(dueNow)}
          </strong>
          {dueNow !== null && <span className="text-sm font-medium text-[var(--text-secondary)]">/mês</span>}
        </div>
      </header>

      <dl className="flex flex-col divide-y divide-[var(--border-default)] border-y border-[var(--border-default)]">
        {rows.map((row) => (
          <div key={row.label} className="flex items-start justify-between gap-4 py-2.5">
            <div className="flex min-w-0 flex-col gap-0.5">
              <dt className="text-sm font-semibold text-[var(--text-primary)]">{row.label}</dt>
              <dd className="text-xs leading-relaxed text-[var(--text-secondary)]">{row.detail}</dd>
            </div>
            <span className="shrink-0 text-base font-bold tabular-nums text-[var(--text-primary)]">
              {formatAmount(row.amount)}
            </span>
          </div>
        ))}
      </dl>
    </div>

    {notice && (
      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{notice}</p>
    )}
  </aside>
);
