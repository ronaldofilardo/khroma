'use client';

import type {
  IntegratorPurposeFilter,
  IntegratorRequestFilterCounts,
  IntegratorStatusFilter,
} from '@/modules/equipment/domain/integrator-request-filter-rules';

type FilterBarProps = {
  readonly counts: IntegratorRequestFilterCounts;
  readonly statusFilter: IntegratorStatusFilter;
  readonly purposeFilter: IntegratorPurposeFilter;
  readonly onStatusChange: (next: IntegratorStatusFilter) => void;
  readonly onPurposeChange: (next: IntegratorPurposeFilter) => void;
};

const PURPOSE_OPTIONS: readonly { readonly key: IntegratorPurposeFilter; readonly label: string }[] = [
  { key: 'all', label: 'Todos' },
  { key: 'consumer', label: 'Para Cliente' },
  { key: 'stock', label: 'Estoque Próprio' },
];

export function IntegratorRequestFilterBar({
  counts,
  statusFilter,
  purposeFilter,
  onStatusChange,
  onPurposeChange,
}: FilterBarProps) {
  const statusPills: readonly { readonly key: IntegratorStatusFilter; readonly label: string; readonly count: number }[] = [
    { key: 'all', label: 'Todos', count: counts.all },
    { key: 'pending', label: 'Aguardando', count: counts.pending },
    { key: 'in_transit', label: 'Em trânsito / Parcial', count: counts.inTransit },
    { key: 'released', label: 'Liberados', count: counts.released },
    { key: 'closed', label: 'Cancelados / Recusados', count: counts.closed },
  ];

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border-subtle)] pb-3">
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrar por status do pedido">
        {statusPills.map((pill) => {
          const active = statusFilter === pill.key;
          return (
            <button
              key={pill.key}
              type="button"
              aria-pressed={active}
              onClick={() => onStatusChange(pill.key)}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                active
                  ? 'border-[var(--status-info-border)] bg-[var(--status-info-surface)] text-[var(--status-info-text)]'
                  : 'border-[var(--color-border-subtle)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-subtle)]'
              }`}
            >
              {pill.label} ({pill.count})
            </button>
          );
        })}
      </div>

      <div className="inline-flex rounded-md border border-[var(--color-border-subtle)] p-0.5" role="group" aria-label="Filtrar por finalidade">
        {PURPOSE_OPTIONS.map((option) => {
          const active = purposeFilter === option.key;
          return (
            <button
              key={option.key}
              type="button"
              aria-pressed={active}
              onClick={() => onPurposeChange(option.key)}
              className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                active
                  ? 'bg-[var(--accent-brand)] text-[var(--accent-brand-contrast)]'
                  : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
