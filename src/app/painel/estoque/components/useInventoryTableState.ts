'use client';

import { useMemo, useState } from 'react';
import { resolveActiveRequestCodes } from '@/modules/equipment/domain/request-link-rules';
import { matchesInventorySearch } from '@/modules/equipment/domain/request-search-rules';
import { computeInventorySummary, matchesInventoryKpiBucket, type InventoryKpiBucket } from '@/modules/equipment/domain/inventory-summary-rules';
import { groupInventoryByBatch, groupInventoryByCustody, type InventoryViewMode } from '@/modules/equipment/domain/inventory-grouping-rules';
import { sortInventoryEntries, type InventorySortColumn } from '@/modules/equipment/domain/inventory-sort-rules';
import type { StockInventoryItemDto } from '../types';
import type { InventoryFacetOptions, InventoryFiltersState } from './InventoryFilterBar';

export type EnrichedInventoryEntry = StockInventoryItemDto & {
  readonly activeRequestCode: string | null;
  readonly originRequestCode: string | null;
};

const EMPTY_FILTERS: InventoryFiltersState = { productId: '', distributorId: '', integratorId: '', batchCode: '' };
const PAGE_SIZE = 50;

function extractFacetOptions(inventory: readonly StockInventoryItemDto[]): InventoryFacetOptions {
  const prodMap = new Map<string, string>();
  const distMap = new Map<string, string>();
  const intMap = new Map<string, string>();
  const batchSet = new Set<string>();
  for (const rec of inventory) {
    prodMap.set(rec.product.id, `${rec.product.code} — ${rec.product.name}`);
    if (rec.distributorOrg) distMap.set(rec.distributorOrg.id, rec.distributorOrg.name);
    if (rec.assignedOrg) intMap.set(rec.assignedOrg.id, rec.assignedOrg.name);
    if (rec.batch?.code) batchSet.add(rec.batch.code);
  }
  const toOpts = (source: Map<string, string>) =>
    Array.from(source.entries()).map(([id, label]) => ({ id, label })).sort((left, right) => left.label.localeCompare(right.label, 'pt-BR'));
  return { products: toOpts(prodMap), distributors: toOpts(distMap), integrators: toOpts(intMap), batches: Array.from(batchSet).sort() };
}

export function useInventoryTableState(inventory: readonly StockInventoryItemDto[]) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeBucket, setActiveBucket] = useState<InventoryKpiBucket>('ALL');
  const [viewMode, setViewMode] = useState<InventoryViewMode>('CUSTODY');
  const [filters, setFilters] = useState<InventoryFiltersState>(EMPTY_FILTERS);
  const [sortColumn, setSortColumn] = useState<InventorySortColumn>('serialNumber');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [currentPage, setCurrentPage] = useState(1);

  const summary = useMemo(() => computeInventorySummary(inventory), [inventory]);
  const facetOptions = useMemo(() => extractFacetOptions(inventory), [inventory]);
  const enriched = useMemo<EnrichedInventoryEntry[]>(
    () => inventory.map((rec) => ({ ...rec, ...resolveActiveRequestCodes(rec.status, rec.fulfillments) })),
    [inventory],
  );

  const sortedFiltered = useMemo(() => {
    const filtered = enriched.filter((rec) =>
      matchesInventoryKpiBucket(rec, activeBucket) &&
      (!filters.productId || rec.product.id === filters.productId) &&
      (!filters.distributorId || rec.distributorOrg?.id === filters.distributorId) &&
      (!filters.integratorId || rec.assignedOrg?.id === filters.integratorId) &&
      (!filters.batchCode || rec.batch?.code === filters.batchCode) &&
      matchesInventorySearch(rec, searchQuery),
    );
    return sortInventoryEntries(filtered, sortColumn, sortDirection);
  }, [enriched, activeBucket, filters, searchQuery, sortColumn, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(sortedFiltered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedEntries = useMemo(() => sortedFiltered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE), [sortedFiltered, safePage]);
  const groupedEntries = useMemo(
    () => (viewMode === 'CUSTODY' ? groupInventoryByCustody(sortedFiltered) : viewMode === 'BATCH' ? groupInventoryByBatch(sortedFiltered) : []),
    [sortedFiltered, viewMode],
  );

  const toggleSort = (column: InventorySortColumn) => {
    if (sortColumn === column) setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    else { setSortColumn(column); setSortDirection('asc'); }
    setCurrentPage(1);
  };

  const updateFilters = (patch: Partial<InventoryFiltersState>) => { setFilters((prev) => ({ ...prev, ...patch })); setCurrentPage(1); };
  const clearAll = () => { setSearchQuery(''); setActiveBucket('ALL'); setFilters(EMPTY_FILTERS); setCurrentPage(1); };
  const hasActiveFilters = Boolean(searchQuery || activeBucket !== 'ALL' || filters.productId || filters.distributorId || filters.integratorId || filters.batchCode);

  return {
    summary, facetOptions, searchQuery, setSearchQuery: (val: string) => { setSearchQuery(val); setCurrentPage(1); },
    activeBucket, setActiveBucket: (bucket: InventoryKpiBucket) => { setActiveBucket(bucket); setCurrentPage(1); },
    viewMode, setViewMode, filters, updateFilters, clearAll, hasActiveFilters,
    sortColumn, sortDirection, toggleSort, sortedFiltered, pagedEntries, groupedEntries, safePage, totalPages, setCurrentPage,
  };
}
