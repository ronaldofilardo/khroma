'use client';

import type { BatchStatusFilter } from '@/modules/equipment/domain/batch-list-query-rules';
import { TableSearchInput } from '@/app/painel/components/TableSearchInput';

type FilterBarProps = {
  readonly searchQuery: string;
  readonly onSearchChange: (nextValue: string) => void;
  readonly statusFilter: BatchStatusFilter;
  readonly onStatusChange: (nextStatus: BatchStatusFilter) => void;
  readonly totalCount: number;
  readonly openCount: number;
  readonly completedCount: number;
};

export function BatchListFilterBar({
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusChange,
  totalCount,
  openCount,
  completedCount,
}: FilterBarProps) {
  const chips: readonly { readonly key: BatchStatusFilter; readonly label: string; readonly count: number }[] = [
    { key: 'ALL', label: 'Todos', count: totalCount },
    { key: 'OPEN', label: 'Em aberto', count: openCount },
    { key: 'COMPLETED', label: 'Concluídos', count: completedCount },
  ];

  return (
    <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrar lotes por situação">
        {chips.map((chip) => {
          const isActive = statusFilter === chip.key;
          return (
            <button
              key={chip.key}
              type="button"
              aria-pressed={isActive}
              onClick={() => onStatusChange(chip.key)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                isActive
                  ? 'bg-[var(--accent-brand)] text-[var(--accent-brand-contrast)]'
                  : 'bg-[var(--color-surface-subtle)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              {chip.label} ({chip.count})
            </button>
          );
        })}
      </div>

      <TableSearchInput
        value={searchQuery}
        onChange={onSearchChange}
        placeholder="Buscar lote, NF, fornecedor ou S/N..."
        label="Buscar lotes por código, NF, fornecedor ou S/N"
      />
    </div>
  );
}
