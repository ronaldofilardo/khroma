'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { listStockTrackingAction } from '@/modules/equipment/server/stock-tracking-action';
import type { StockTrackingPageDto } from '@/modules/equipment/server/stock-tracking-types';
import type { StockTrackingQueryInput } from '@/modules/equipment/stock-tracking-schemas';

export type EquipmentsAsyncState =
  | { readonly status: 'loading'; readonly pageData: StockTrackingPageDto | null }
  | { readonly status: 'error'; readonly message: string; readonly pageData: StockTrackingPageDto | null }
  | { readonly status: 'success'; readonly pageData: StockTrackingPageDto };

export type SimulatorEquipmentsQuery = Pick<
  StockTrackingQueryInput,
  'page' | 'pageSize' | 'search' | 'inventoryStatus' | 'activationStatus' | 'locationPrecision'
>;

const INITIAL_QUERY: SimulatorEquipmentsQuery = {
  page: 1,
  pageSize: 50,
  search: '',
};

export function useSimulatorEquipments() {
  const [query, setQuery] = useState<SimulatorEquipmentsQuery>(INITIAL_QUERY);
  const [searchDraft, setSearchDraft] = useState('');
  const [asyncState, setAsyncState] = useState<EquipmentsAsyncState>({ status: 'loading', pageData: null });
  const seqRef = useRef(0);
  const queryRef = useRef(query);
  queryRef.current = query;

  const fetchEquipments = useCallback(async (nextQuery: SimulatorEquipmentsQuery) => {
    const seq = ++seqRef.current;
    setAsyncState((prev) => ({ status: 'loading', pageData: prev.pageData }));
    const result = await listStockTrackingAction(nextQuery);
    if (seq !== seqRef.current) return;
    if (result.ok) {
      setAsyncState({ status: 'success', pageData: result.data });
      return;
    }
    setAsyncState((prev) => ({ status: 'error', message: result.message, pageData: prev.pageData }));
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = searchDraft.trim();
      setQuery((prev) => (prev.search === trimmed ? prev : { ...prev, search: trimmed, page: 1 }));
    }, 300);
    return () => clearTimeout(timer);
  }, [searchDraft]);

  useEffect(() => {
    void fetchEquipments(query);
  }, [query, fetchEquipments]);

  const updateQuery = useCallback((patch: Partial<SimulatorEquipmentsQuery>) => {
    setQuery((prev) => ({ ...prev, ...patch, page: patch.page ?? 1 }));
  }, []);

  const clearFilters = useCallback(() => {
    setSearchDraft('');
    setQuery(INITIAL_QUERY);
  }, []);

  const refreshNow = useCallback(() => {
    void fetchEquipments(queryRef.current);
  }, [fetchEquipments]);

  const hasActiveFilters = Boolean(
    query.search || query.inventoryStatus || query.activationStatus || query.locationPrecision,
  );

  return useMemo(() => ({
    query,
    searchDraft,
    setSearchDraft,
    asyncState,
    isLoading: asyncState.status === 'loading',
    hasActiveFilters,
    updateQuery,
    clearFilters,
    refreshNow,
  }), [query, searchDraft, asyncState, hasActiveFilters, updateQuery, clearFilters, refreshNow]);
}
