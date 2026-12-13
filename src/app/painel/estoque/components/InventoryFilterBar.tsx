'use client';

import type { InventoryViewMode } from '@/modules/equipment/domain/inventory-grouping-rules';
import { TableSearchInput } from '@/app/painel/components/TableSearchInput';

export type InventoryFacetOptions = {
  readonly products: readonly { readonly id: string; readonly label: string }[];
  readonly distributors: readonly { readonly id: string; readonly label: string }[];
  readonly integrators: readonly { readonly id: string; readonly label: string }[];
  readonly batches: readonly string[];
};

export type InventoryFiltersState = {
  readonly productId: string;
  readonly distributorId: string;
  readonly integratorId: string;
  readonly batchCode: string;
};

export function InventoryFilterBar({
  searchQuery,
  onSearchChange,
  viewMode,
  onViewModeChange,
  filters,
  options,
  onFilterChange,
  onClearAll,
  hasActiveFilters,
}: {
  readonly searchQuery: string;
  readonly onSearchChange: (nextValue: string) => void;
  readonly viewMode: InventoryViewMode;
  readonly onViewModeChange: (mode: InventoryViewMode) => void;
  readonly filters: InventoryFiltersState;
  readonly options: InventoryFacetOptions;
  readonly onFilterChange: (patch: Partial<InventoryFiltersState>) => void;
  readonly onClearAll: () => void;
  readonly hasActiveFilters: boolean;
}) {
  const viewTabs: readonly { readonly key: InventoryViewMode; readonly label: string }[] = [
    { key: 'CUSTODY', label: 'Por Custódia' },
    { key: 'BATCH', label: 'Por Lote' },
    { key: 'FLAT', label: 'Lista Completa' },
  ];

  return (
    <div className="mb-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Modo de visualização do inventário">
          {viewTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              aria-pressed={viewMode === tab.key}
              onClick={() => onViewModeChange(tab.key)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                viewMode === tab.key
                  ? 'bg-[var(--accent-brand)] text-[var(--accent-brand-contrast)]'
                  : 'bg-[var(--color-surface-subtle)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <TableSearchInput value={searchQuery} onChange={onSearchChange} placeholder="Buscar S/N, Pedido, lote ou parceiro..." label="Buscar inventário global" />
          {hasActiveFilters && (
            <button type="button" onClick={onClearAll} className="rounded border border-[var(--color-border-subtle)] px-2.5 py-1.5 text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
              Limpar filtros
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
        <select aria-label="Filtrar por produto" value={filters.productId} onChange={(event) => onFilterChange({ productId: event.target.value })} className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-2.5 py-1.5 text-[var(--color-text-primary)]">
          <option value="">Todos os produtos</option>
          {options.products.map((prod) => <option key={prod.id} value={prod.id}>{prod.label}</option>)}
        </select>
        <select aria-label="Filtrar por distribuidor" value={filters.distributorId} onChange={(event) => onFilterChange({ distributorId: event.target.value })} className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-2.5 py-1.5 text-[var(--color-text-primary)]">
          <option value="">Todos os distribuidores</option>
          {options.distributors.map((dist) => <option key={dist.id} value={dist.id}>{dist.label}</option>)}
        </select>
        <select aria-label="Filtrar por integrador" value={filters.integratorId} onChange={(event) => onFilterChange({ integratorId: event.target.value })} className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-2.5 py-1.5 text-[var(--color-text-primary)]">
          <option value="">Todos os integradores</option>
          {options.integrators.map((intOrg) => <option key={intOrg.id} value={intOrg.id}>{intOrg.label}</option>)}
        </select>
        <select aria-label="Filtrar por lote" value={filters.batchCode} onChange={(event) => onFilterChange({ batchCode: event.target.value })} className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-2.5 py-1.5 text-[var(--color-text-primary)]">
          <option value="">Todos os lotes</option>
          {options.batches.map((code) => <option key={code} value={code}>{code}</option>)}
        </select>
      </div>
    </div>
  );
}
