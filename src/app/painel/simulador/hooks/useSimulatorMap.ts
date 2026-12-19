'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { EquipmentMapResponseDto, MapPinDto } from '@/modules/equipment/domain/equipment-map-types';
import type { EquipmentMapQueryInput } from '@/modules/equipment/equipment-map-schemas';
import { getEquipmentMapAction } from '@/modules/equipment/server/equipment-map-action';

export type MapAsyncState =
  | { readonly status: 'loading'; readonly payload: EquipmentMapResponseDto | null }
  | { readonly status: 'error'; readonly message: string; readonly payload: EquipmentMapResponseDto | null }
  | { readonly status: 'success'; readonly payload: EquipmentMapResponseDto };

const INITIAL_QUERY: EquipmentMapQueryInput = {
  locationKind: 'ALL',
  search: '',
};

export function useSimulatorMap() {
  const [query, setQuery] = useState<EquipmentMapQueryInput>(INITIAL_QUERY);
  const [searchDraft, setSearchDraft] = useState('');
  const [asyncState, setAsyncState] = useState<MapAsyncState>({ status: 'loading', payload: null });
  const [selectedPinKey, setSelectedPinKey] = useState<string | null>(null);
  const seqRef = useRef(0);
  const queryRef = useRef(query);
  queryRef.current = query;

  const fetchMap = useCallback(async (nextQuery: EquipmentMapQueryInput) => {
    const seq = ++seqRef.current;
    setAsyncState((prev) => ({ status: 'loading', payload: prev.payload }));
    const result = await getEquipmentMapAction(nextQuery);
    if (seq !== seqRef.current) return;
    if (result.ok) {
      setAsyncState({ status: 'success', payload: result.data });
      return;
    }
    setAsyncState((prev) => ({ status: 'error', message: result.message, payload: prev.payload }));
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = searchDraft.trim();
      setQuery((prev) => (prev.search === trimmed ? prev : { ...prev, search: trimmed }));
    }, 300);
    return () => clearTimeout(timer);
  }, [searchDraft]);

  useEffect(() => {
    void fetchMap(query);
  }, [query, fetchMap]);

  const updateQuery = useCallback((patch: Partial<EquipmentMapQueryInput>) => {
    setQuery((prev) => {
      const next = { ...prev, ...patch };
      if ('distributorId' in patch && patch.distributorId !== prev.distributorId) {
        next.integratorId = undefined;
      }
      return next;
    });
  }, []);

  const clearFilters = useCallback(() => {
    setSearchDraft('');
    setQuery(INITIAL_QUERY);
  }, []);

  const refreshNow = useCallback(() => {
    void fetchMap(queryRef.current);
  }, [fetchMap]);

  const selectedPin: MapPinDto | null = useMemo(() => {
    if (!selectedPinKey || !asyncState.payload) return null;
    return asyncState.payload.pins.find((pin) => pin.pinKey === selectedPinKey) ?? null;
  }, [selectedPinKey, asyncState.payload]);

  const hasActiveFilters = Boolean(
    query.locationKind !== 'ALL' || query.distributorId || query.integratorId
    || query.inventoryStatus || query.activationStatus || query.locationPrecision || query.search,
  );

  return useMemo(() => ({
    query, searchDraft, setSearchDraft, asyncState, isLoading: asyncState.status === 'loading',
    hasActiveFilters, selectedPin, setSelectedPinKey, updateQuery, clearFilters, refreshNow,
  }), [query, searchDraft, asyncState, hasActiveFilters, selectedPin, updateQuery, clearFilters, refreshNow]);
}
