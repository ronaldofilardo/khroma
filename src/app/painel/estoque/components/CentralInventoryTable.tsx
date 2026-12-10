'use client';

import { SortableTableHeader } from '@/app/painel/components/SortableTableHeader';
import type { StockInventoryItemDto } from '../types';
import { CentralInventoryRow } from './CentralInventoryRow';
import { InventoryFilterBar } from './InventoryFilterBar';
import { InventoryGroupedView } from './InventoryGroupedView';
import { InventoryKpiSummaryBar } from './InventoryKpiSummaryBar';
import { useInventoryTableState } from './useInventoryTableState';

export function CentralInventoryTable({ inventory }: { readonly inventory: readonly StockInventoryItemDto[] }) {
  const table = useInventoryTableState(inventory);

  return (
    <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 shadow-sm">
      <div className="mb-4">
        <h2 className="text-base font-bold text-[var(--color-text-primary)]">
          3. Rastreabilidade Global de Números de Série
        </h2>
        <p className="text-xs text-[var(--color-text-secondary)]">
          Visão consolidada da cadeia de custódia (Central → Distribuidor → Integrador → Consumidor).
        </p>
      </div>

      <InventoryKpiSummaryBar summary={table.summary} activeBucket={table.activeBucket} onSelectBucket={table.setActiveBucket} />
      <InventoryFilterBar
        searchQuery={table.searchQuery}
        onSearchChange={table.setSearchQuery}
        viewMode={table.viewMode}
        onViewModeChange={table.setViewMode}
        filters={table.filters}
        options={table.facetOptions}
        onFilterChange={table.updateFilters}
        onClearAll={table.clearAll}
        hasActiveFilters={table.hasActiveFilters}
      />

      {table.sortedFiltered.length === 0 ? (
        <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-6 text-center text-xs text-[var(--color-text-muted)]">
          {inventory.length === 0 ? 'Nenhum equipamento cadastrado no inventário físico.' : 'Nenhum equipamento encontrado para os filtros selecionados.'}
        </div>
      ) : table.viewMode !== 'FLAT' ? (
        <InventoryGroupedView groups={table.groupedEntries} sortColumn={table.sortColumn} sortDirection={table.sortDirection} onSort={table.toggleSort} />
      ) : (
        <div className="flex flex-col gap-3">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
                <tr>
                  <SortableTableHeader label="S/N & Produto" column="serialNumber" activeColumn={table.sortColumn} direction={table.sortDirection} onSort={table.toggleSort} />
                  <SortableTableHeader label="Status de Custódia" column="status" activeColumn={table.sortColumn} direction={table.sortDirection} onSort={table.toggleSort} />
                  <SortableTableHeader label="Custódia Atual" column="distributor" activeColumn={table.sortColumn} direction={table.sortDirection} onSort={table.toggleSort} />
                  <th className="py-2 font-medium">ID do Pedido</th>
                  <th className="py-2 font-medium text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border-subtle)]">
                {table.pagedEntries.map((entry) => (
                  <CentralInventoryRow key={entry.id} record={entry} activeRequestCode={entry.activeRequestCode} originRequestCode={entry.originRequestCode} />
                ))}
              </tbody>
            </table>
          </div>
          {table.totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-[var(--color-text-secondary)] pt-2 border-t border-[var(--color-border-subtle)]">
              <span>Página {table.safePage} de {table.totalPages} ({table.sortedFiltered.length} unidades)</span>
              <div className="flex gap-2">
                <button type="button" disabled={table.safePage <= 1} onClick={() => table.setCurrentPage((prev) => Math.max(1, prev - 1))} className="rounded border border-[var(--color-border-subtle)] px-2.5 py-1 disabled:opacity-40">Anterior</button>
                <button type="button" disabled={table.safePage >= table.totalPages} onClick={() => table.setCurrentPage((prev) => Math.min(table.totalPages, prev + 1))} className="rounded border border-[var(--color-border-subtle)] px-2.5 py-1 disabled:opacity-40">Próxima</button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
