import type { ExecutiveRevenueSplit } from '@/modules/billing/server/executive-dashboard-types';
import { formatCurrencyBrl } from './executive-format';
import { Heading } from '@/design-system/typography/heading';

function percentOf(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((part / total) * 100);
}

export function RevenueSplitBar({
  split,
  operationalFeeNet,
}: {
  readonly split: ExecutiveRevenueSplit;
  readonly operationalFeeNet: number;
}) {
  const total = Math.max(0, split.grossLicenses);
  const rows = [
    {
      label: 'SUPORTE (líquido)',
      amount: split.supportAmount,
      percent: percentOf(split.supportAmount, total),
      barClass: 'bg-[var(--accent-brand)]',
    },
    {
      label: 'Fornecedor',
      amount: split.supplierAmount,
      percent: percentOf(split.supplierAmount, total),
      barClass: 'bg-[var(--accent-trust)]',
    },
    {
      label: 'Gestor regional',
      amount: split.managerAmount,
      percent: percentOf(split.managerAmount, total),
      barClass: 'bg-[var(--border-strong)]',
    },
  ];

  return (
    <section className="flex flex-col justify-between gap-4 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
      <div>
        <Heading as="h2" variant="section">Para onde vai cada R$ 100</Heading>
        <p className="text-xs text-[var(--text-muted)]">
          Divisão das licenças apuradas no período ({formatCurrencyBrl(total)}).
        </p>
      </div>

      {total <= 0 ? (
        <p className="rounded-[var(--radius-sm)] bg-[var(--surface-subtle)] px-3 py-6 text-center text-sm text-[var(--text-muted)]">
          Sem apuração de distribuição registrada para este período.
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex h-3 w-full overflow-hidden rounded-[var(--radius-xs)] bg-[var(--surface-inset)]" aria-hidden="true">
            {rows.map((row) => (
              <div
                key={row.label}
                className={row.barClass}
                style={{ width: `${row.percent}%` }}
              />
            ))}
          </div>
          <ul className="flex flex-col gap-2">
            {rows.map((row) => (
              <li key={row.label} className="flex items-center justify-between gap-3 text-sm">
                <span className="flex items-center gap-2 text-[var(--text-secondary)]">
                  <span className={`inline-block h-2.5 w-2.5 rounded-[var(--radius-xs)] ${row.barClass}`} aria-hidden="true" />
                  {row.label}
                </span>
                <span className="font-mono tabular-nums text-[var(--text-primary)]">
                  {formatCurrencyBrl(row.amount)} ({row.percent}%)
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs">
        <span className="text-[var(--text-secondary)]">Taxa operacional (R$ 2,00 · 100% SUPORTE)</span>
        <span className="font-mono font-semibold tabular-nums text-[var(--text-primary)]">
          {formatCurrencyBrl(operationalFeeNet)}
        </span>
      </div>
    </section>
  );
}
