'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { ScopedComodatoRowDto } from '@/modules/billing/server/comodato-admin-types';
import {
  listSuporteBatchesAction,
  listSuporteDispatchTabAction,
} from '@/modules/equipment/server/suporte-distribution-tab-action';
import { loadDemandTabAction } from '@/modules/equipment/server/demand-tab-action';
import type { DemandTabPayloadDto } from '@/modules/equipment/server/demand-consolidation-types';
import type { BatchItemDto, StockInventoryItemDto } from '../stock-types';
import type { StockWorkspaceTab } from './StockWorkspaceTabs';

export type SuporteDispatchPayload = {
  readonly availableStock: readonly StockInventoryItemDto[];
  readonly requests: readonly EquipmentRequestDto[];
  readonly comodatoBoletos: readonly ScopedComodatoRowDto[];
  readonly distributorHeldStock?: Readonly<Record<string, number>>;
  readonly incomingByProduct?: Readonly<Record<string, number>>;
};

type LazyOptions = {
  readonly initialTab?: string;
  readonly initialBatches?: readonly BatchItemDto[] | null;
  readonly initialDispatch?: SuporteDispatchPayload | null;
  readonly initialDemand?: DemandTabPayloadDto | null;
};

function normalizeTab(tab?: string): StockWorkspaceTab {
  if (tab === 'consolidated' || tab === 'dispatch' || tab === 'batches' || tab === 'demand' || tab === 'stock') return tab;
  return 'consolidated';
}

export function useLazySuporteTabs({
  initialTab,
  initialBatches = null,
  initialDispatch = null,
  initialDemand = null,
}: LazyOptions) {
  const [activeTab, setActiveTab] = useState<StockWorkspaceTab>(() => normalizeTab(initialTab));
  const [batches, setBatches] = useState<readonly BatchItemDto[] | null>(initialBatches);
  const [dispatch, setDispatch] = useState<SuporteDispatchPayload | null>(initialDispatch);
  const [demand, setDemand] = useState<DemandTabPayloadDto | null>(initialDemand);
  const [isLoadingTab, setIsLoadingTab] = useState(false);
  const [tabError, setTabError] = useState<string | null>(null);
  const batchesLoadedRef = useRef(initialBatches !== null);
  const prevInitialTabRef = useRef(initialTab);

  const loadBatches = useCallback(async (force = false) => {
    if (!force && batchesLoadedRef.current) return;
    setIsLoadingTab(true);
    setTabError(null);
    const res = await listSuporteBatchesAction({ page: 1, pageSize: 50 });
    setIsLoadingTab(false);
    if (res.ok) {
      batchesLoadedRef.current = true;
      setBatches(res.data.rows);
    } else setTabError(res.message);
  }, []);

  const loadDispatch = useCallback(async () => {
    setIsLoadingTab(true);
    setTabError(null);
    const res = await listSuporteDispatchTabAction({ page: 1, pageSize: 50 });
    setIsLoadingTab(false);
    if (res.ok) setDispatch(res.data);
    else setTabError(res.message);
  }, []);

  const loadDemand = useCallback(async () => {
    setIsLoadingTab(true);
    setTabError(null);
    const res = await loadDemandTabAction();
    setIsLoadingTab(false);
    if (res.ok) setDemand(res.data);
    else setTabError(res.message);
  }, []);

  const selectTab = useCallback((nextTab: StockWorkspaceTab) => {
    setActiveTab(nextTab);
    if (nextTab === 'batches') void loadBatches();
    if (nextTab === 'dispatch') void loadDispatch();
    if (nextTab === 'demand') void loadDemand();
  }, [loadBatches, loadDispatch, loadDemand]);

  const invalidateAfterMutation = useCallback(() => {
    if (activeTab === 'batches') void loadBatches(true);
    if (activeTab === 'dispatch') void loadDispatch();
    if (activeTab === 'demand') void loadDemand();
    if (activeTab !== 'dispatch') setDispatch(null);
    if (activeTab !== 'demand') setDemand(null);
  }, [activeTab, loadBatches, loadDispatch, loadDemand]);

  useEffect(() => {
    if (initialTab === prevInitialTabRef.current) return;
    prevInitialTabRef.current = initialTab;
    selectTab(normalizeTab(initialTab));
  }, [initialTab, selectTab]);

  return { activeTab, batches, dispatch, demand, isLoadingTab, tabError, selectTab, reloadActiveTab: invalidateAfterMutation, invalidateAfterMutation };
}
