'use client';

import { useMemo, useState } from 'react';
import {
  filterAndSortBatches,
  isBatchOpenForSerials,
  type BatchSortColumn,
  type BatchStatusFilter,
  type SortDirection,
} from '@/modules/equipment/domain/batch-list-query-rules';
import { SortableTableHeader } from '@/app/painel/components/SortableTableHeader';
import type { BatchItemDto, OptionDto } from '../stock-types';
import { BatchListFilterBar } from './BatchListFilterBar';
import { BatchListRow } from './BatchListRow';
import { BatchSerialDesktopInputModal } from './BatchSerialDesktopInputModal';
import { Heading } from '@/design-system/typography/heading';

export function BatchesListCard({
  batches, products = [], onOpenCreateModal, onSerialsMutated,
}: {
  readonly batches: readonly BatchItemDto[]; readonly products?: readonly OptionDto[];
  readonly onOpenCreateModal: () => void; readonly onSerialsMutated?: () => void;
}) {
  const [selectedBatch, setSelectedBatch] = useState<BatchItemDto | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<BatchStatusFilter>('ALL');
  const [sortColumn, setSortColumn] = useState<BatchSortColumn>('receivedAt');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const openCount = useMemo(() => batches.filter(isBatchOpenForSerials).length, [batches]);
  const completedCount = batches.length - openCount;
  const visibleBatches = useMemo(
    () => filterAndSortBatches(batches, { searchQuery, statusFilter, sortColumn, sortDirection }),
    [batches, searchQuery, statusFilter, sortColumn, sortDirection],
  );
  const toggleSort = (column: BatchSortColumn) => {
    if (sortColumn === column) setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    else { setSortColumn(column); setSortDirection('asc'); }
  };

  return (
    <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6">
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Heading as="h2" variant="section" className="font-bold">
            Lotes de Entrada de Hardware (Fornecedores & Fornecedores)
          </Heading>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Remessas recebidas no estoque central. Lotes abertos aceitam entrada de seriais a qualquer momento.
          </p>
        </div>
        <button type="button" onClick={onOpenCreateModal} className="rounded bg-[var(--accent-brand)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)] transition-colors self-start sm:self-auto">
          + Dar Entrada em Novo Lote
        </button>
      </div>
      <BatchListFilterBar
        searchQuery={searchQuery} onSearchChange={setSearchQuery}
        statusFilter={statusFilter} onStatusChange={setStatusFilter}
        totalCount={batches.length} openCount={openCount} completedCount={completedCount}
      />
      {visibleBatches.length === 0 ? (
        <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-6 text-center text-xs text-[var(--color-text-muted)]">
          {batches.length === 0 ? 'Nenhum lote de fornecedor cadastrado no sistema.' : 'Nenhum lote encontrado para o filtro informado.'}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
              <tr>
                <SortableTableHeader label="Lote" column="code" activeColumn={sortColumn} direction={sortDirection} onSort={toggleSort} />
                <SortableTableHeader label="NF Fornecedor" column="supplierInvoiceNumber" activeColumn={sortColumn} direction={sortDirection} onSort={toggleSort} />
                <SortableTableHeader label="Status & Progresso" column="status" activeColumn={sortColumn} direction={sortDirection} onSort={toggleSort} />
                <SortableTableHeader label="Fornecedor" column="supplier" activeColumn={sortColumn} direction={sortDirection} onSort={toggleSort} />
                <SortableTableHeader label="Estoque Central" column="central" activeColumn={sortColumn} direction={sortDirection} onSort={toggleSort} />
                <SortableTableHeader label="Em Campo" column="distributed" activeColumn={sortColumn} direction={sortDirection} onSort={toggleSort} />
                <SortableTableHeader label="Data" column="receivedAt" activeColumn={sortColumn} direction={sortDirection} onSort={toggleSort} />
                <th className="py-2 font-medium text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border-subtle)]">
              {visibleBatches.map((batch) => (
                <BatchListRow key={batch.id} batch={batch} onSelect={setSelectedBatch} />
              ))}
            </tbody>
          </table>
        </div>
      )}
      {selectedBatch && (
        <BatchSerialDesktopInputModal
          key={selectedBatch.id} batch={selectedBatch} products={products}
          onClose={() => setSelectedBatch(null)}
          onSaved={() => { setSelectedBatch(null); onSerialsMutated?.(); }}
        />
      )}
    </section>
  );
}
