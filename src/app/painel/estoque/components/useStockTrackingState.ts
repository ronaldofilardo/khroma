'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { StockKpiBucket } from '@/modules/equipment/domain/stock-tracking-stage-types';
import type { StockTrackingQueryInput } from '@/modules/equipment/stock-tracking-schemas';
import { getStockSerialDetailAction, listStockTrackingAction } from '@/modules/equipment/server/stock-tracking-action';
import type { StockTrackingPageDto } from '@/modules/equipment/server/stock-tracking-types';
import type { StockSerialDetailDto } from '@/modules/equipment/server/stock-tracking-detail-types';

export type SerialDetailAsyncState =
  | { readonly status: 'idle' }
  | { readonly status: 'loading'; readonly serialNumber: string }
  | { readonly status: 'error'; readonly serialNumber: string; readonly message: string }
  | { readonly status: 'success'; readonly detail: StockSerialDetailDto };

type TrackingEnvelope<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly message: string };

type TrackingHookOptions = {
  readonly listAction?: (input: Partial<StockTrackingQueryInput>) => Promise<TrackingEnvelope<StockTrackingPageDto>>;
  readonly detailAction?: (serialNumber: string) => Promise<TrackingEnvelope<StockSerialDetailDto>>;
  readonly initialSearch?: string;
  readonly initialBucket?: StockKpiBucket;
};

const EMPTY_QUERY: StockTrackingQueryInput = { page: 1, pageSize: 50, search: '', bucket: 'ALL' };

export function useStockTrackingState(initialPage: StockTrackingPageDto, options: TrackingHookOptions = {}) {
  const listAction = options.listAction ?? listStockTrackingAction;
  const detailAction = options.detailAction ?? getStockSerialDetailAction;
  const startSearch = options.initialSearch?.trim() ?? '';
  const startBucket = options.initialBucket ?? 'ALL';

  const [pageData, setPageData] = useState<StockTrackingPageDto>(initialPage);
  const [query, setQuery] = useState<StockTrackingQueryInput>({ ...EMPTY_QUERY, search: startSearch, bucket: startBucket });
  const [searchDraft, setSearchDraft] = useState(startSearch);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [detailState, setDetailState] = useState<SerialDetailAsyncState>({ status: 'idle' });
  const seqRef = useRef(0);
  const mountedRef = useRef(false);
  const queryRef = useRef(query);
  queryRef.current = query;

  const fetchTracking = useCallback(async (nextQuery: StockTrackingQueryInput) => {
    const seq = ++seqRef.current;
    setIsLoading(true);
    setErrorMessage(null);
    const result = await listAction(nextQuery);
    if (seq !== seqRef.current) return;
    setIsLoading(false);
    if (result.ok) setPageData(result.data);
    else setErrorMessage(result.message);
  }, [listAction]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery((prev) => (prev.search === searchDraft.trim() ? prev : { ...prev, search: searchDraft.trim(), page: 1 }));
    }, 300);
    return () => clearTimeout(timer);
  }, [searchDraft]);

  useEffect(() => {
    if (!mountedRef.current) { mountedRef.current = true; return; }
    void fetchTracking(query);
  }, [query, fetchTracking]);

  const updateQuery = useCallback((patch: Partial<StockTrackingQueryInput>) => {
    setQuery((prev) => ({ ...prev, ...patch, page: patch.page ?? 1 }));
  }, []);

  const clearFilters = useCallback(() => {
    setSearchDraft('');
    setQuery(EMPTY_QUERY);
  }, []);

  const refreshNow = useCallback(() => { void fetchTracking(queryRef.current); }, [fetchTracking]);

  const openSerialDetail = useCallback(async (serialNumber: string) => {
    setDetailState({ status: 'loading', serialNumber });
    const result = await detailAction(serialNumber);
    if (result.ok) setDetailState({ status: 'success', detail: result.data });
    else setDetailState({ status: 'error', serialNumber, message: result.message });
  }, [detailAction]);

  const closeSerialDetail = useCallback(() => setDetailState({ status: 'idle' }), []);
  const hasActiveFilters = Boolean(
    query.search || query.bucket !== 'ALL' || query.stage || query.kitRole || query.comodatoState
    || query.licenseState || query.productId || query.distributorId || query.batchCode,
  );

  return useMemo(() => ({
    pageData, query, searchDraft, setSearchDraft, isLoading, errorMessage,
    updateQuery, clearFilters, refreshNow, hasActiveFilters,
    detailState, openSerialDetail, closeSerialDetail,
  }), [
    pageData, query, searchDraft, isLoading, errorMessage,
    updateQuery, clearFilters, refreshNow, hasActiveFilters,
    detailState, openSerialDetail, closeSerialDetail,
  ]);
}
