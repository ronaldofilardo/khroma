'use client';

import { INPUT_CLASS } from '@/design-system/tokens/input';
import type { ProductFilterCriteria } from './product-filter';

type ProductFilterBarProps = {
  readonly filters: ProductFilterCriteria;
  readonly onChange: (filters: ProductFilterCriteria) => void;
  readonly totalCount: number;
  readonly filteredCount: number;
};

export function ProductFilterBar({
  filters,
  onChange,
  totalCount,
  filteredCount,
}: ProductFilterBarProps) {
  const hasActiveFilters = Boolean(filters.codeQuery.trim() || filters.nameQuery.trim());

  function handleReset() {
    onChange({ codeQuery: '', nameQuery: '' });
  }

  return (
    <div className="mb-4 flex flex-col gap-3 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="w-full sm:w-56">
          <input
            id="catalog-filter-code"
            name="codeQuery"
            type="search"
            placeholder="Filtrar código... (ex: KME)"
            value={filters.codeQuery}
            onChange={(event) => onChange({ ...filters, codeQuery: event.target.value })}
            className={INPUT_CLASS}
            aria-label="Filtrar por código"
          />
        </div>

        <div className="flex-1">
          <input
            id="catalog-filter-name"
            name="nameQuery"
            type="search"
            placeholder="Filtrar produto / serviço... (ex: Totem, Portaria, LPR)"
            value={filters.nameQuery}
            onChange={(event) => onChange({ ...filters, nameQuery: event.target.value })}
            className={INPUT_CLASS}
            aria-label="Filtrar por produto ou serviço"
          />
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={handleReset}
            className="rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface-subtle)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-border-strong)]"
          >
            Limpar
          </button>
        )}
      </div>

      <div className="text-right text-xs text-[var(--color-text-secondary)] shrink-0">
        Exibindo <strong>{filteredCount}</strong> de <strong>{totalCount}</strong> produtos
      </div>
    </div>
  );
}
