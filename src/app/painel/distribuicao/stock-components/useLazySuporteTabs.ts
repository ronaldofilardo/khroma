'use client';

import { useCallback, useEffect, useState } from 'react';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { ScopedComodatoRowDto } from '@/modules/billing/server/comodato-admin-types';
import {
  listSuporteBatchesAction,
  listSuporteDispatchTabAction,
} from '@/modules/equipment/server/suporte-distribution-tab-action';
import type { BatchItemDto, StockInventoryItemDto } from '../stock-types';
import type { StockWorkspaceTab } from './StockWorkspaceTabs';

export type SuporteDispatchPayload = {
  readonly availableStock: readonly StockInventoryItemDto[];
  readonly requests: readonly EquipmentRequestDto[];
  readonly comodatoBoletos: readonly ScopedComodatoRowDto[];
};

type LazyOptions = {
  readonly initialTab?: string;
  readonly initialBatches?: readonly BatchItemDto[] | null;
  readonly initialDispatch?: SuporteDispatchPayload | null;
};

function normalizeTab(tab?: string): StockWorkspaceTab {
  if (tab === 'dispatch' || tab === 'batches' || tab === 'stock') return tab;
  return 'stock';
}

export function useLazySuporteTabs({
  initialTab,
  initialBatches = null,
  initialDispatch = null,
}: LazyOptions) {
  const [activeTab, setActiveTab] = useState<StockWorkspaceTab>(() => normalizeTab(initialTab));
  const [batches, setBatches] = useState<readonly BatchItemDto[] | null>(initialBatches);
  const [dispatch, setDispatch] = useState<SuporteDispatchPayload | null>(initialDispatch);
  const [isLoadingTab, setIsLoadingTab] = useState(false);
  const [tabError, setTabError] = useState<string | null>(null);

  const loadBatches = useCallback(async (force = false) => {
    if (!force && batches !== null) return;
    setIsLoadingTab(true);
    setTabError(null);
    const res = await listSuporteBatchesAction({ page: 1, pageSize: 50 });
    setIsLoadingTab(false);
    if (res.ok) setBatches(res.data.rows);
    else setTabError(res.message);
  }, [batches]);

  const loadDispatch = useCallback(async (force = false) => {
    if (!force && dispatch !== null) return;
    setIsLoadingTab(true);
    setTabError(null);
    const res = await listSuporteDispatchTabAction({ page: 1, pageSize: 50 });
    setIsLoadingTab(false);
    if (res.ok) setDispatch(res.data);
    else setTabError(res.message);
  }, [dispatch]);

  const selectTab = useCallback((nextTab: StockWorkspaceTab) => {
    setActiveTab(nextTab);
    if (nextTab === 'batches') void loadBatches();
    if (nextTab === 'dispatch') void loadDispatch();
  }, [loadBatches, loadDispatch]);

  const reloadActiveTab = useCallback(() => {
    if (activeTab === 'batches') void loadBatches(true);
    if (activeTab === 'dispatch') void loadDispatch(true);
  }, [activeTab, loadBatches, loadDispatch]);

  useEffect(() => {
    if (initialTab === 'dispatch' || initialTab === 'batches' || initialTab === 'stock') {
      selectTab(initialTab);
    }
  }, [initialTab, selectTab]);

  return { activeTab, batches, dispatch, isLoadingTab, tabError, selectTab, reloadActiveTab };
}
