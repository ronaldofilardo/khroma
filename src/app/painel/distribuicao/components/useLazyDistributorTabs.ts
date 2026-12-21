'use client';

import { useCallback, useState } from 'react';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import {
  listDistributorOperationalStockAction,
  listDistributorReceivedTabAction,
  listDistributorSentTabAction,
} from '@/modules/equipment/server/distributor-distribution-tab-action';
import type { EquipmentItemDto } from '../types';
import type { DistributorWorkspaceTab } from './DistributorWorkspaceTabs';

type LazyOptions = {
  readonly initialTab: DistributorWorkspaceTab;
  readonly initialOperationalStock?: readonly EquipmentItemDto[] | null;
  readonly initialReceived?: readonly EquipmentRequestDto[] | null;
  readonly initialSent?: readonly EquipmentRequestDto[] | null;
};

export function useLazyDistributorTabs({
  initialTab,
  initialOperationalStock = null,
  initialReceived = null,
  initialSent = null,
}: LazyOptions) {
  const [activeTab, setActiveTab] = useState<DistributorWorkspaceTab>(initialTab);
  const [operationalStock, setOperationalStock] = useState<readonly EquipmentItemDto[] | null>(initialOperationalStock);
  const [receivedRequests, setReceivedRequests] = useState<readonly EquipmentRequestDto[] | null>(initialReceived);
  const [sentRequests, setSentRequests] = useState<readonly EquipmentRequestDto[] | null>(initialSent);
  const [isLoadingTab, setIsLoadingTab] = useState(false);
  const [tabError, setTabError] = useState<string | null>(null);

  const loadReceived = useCallback(async (force = false) => {
    if (!force && receivedRequests !== null && operationalStock !== null) return;
    setIsLoadingTab(true);
    setTabError(null);
    const res = await listDistributorReceivedTabAction({ page: 1, pageSize: 50 });
    setIsLoadingTab(false);
    if (res.ok) {
      setReceivedRequests(res.data.receivedRequests);
      setOperationalStock(res.data.operationalStock);
    } else setTabError(res.message);
  }, [receivedRequests, operationalStock]);

  const loadSent = useCallback(async (force = false) => {
    if (!force && sentRequests !== null) return;
    setIsLoadingTab(true);
    setTabError(null);
    const res = await listDistributorSentTabAction({ page: 1, pageSize: 50 });
    setIsLoadingTab(false);
    if (res.ok) setSentRequests(res.data);
    else setTabError(res.message);
  }, [sentRequests]);

  const ensureReceivedRequests = useCallback(async (): Promise<readonly EquipmentRequestDto[]> => {
    if (receivedRequests !== null) return receivedRequests;
    const res = await listDistributorReceivedTabAction({ page: 1, pageSize: 50 });
    if (!res.ok) return [];
    setReceivedRequests(res.data.receivedRequests);
    setOperationalStock(res.data.operationalStock);
    return res.data.receivedRequests;
  }, [receivedRequests]);

  const ensureOperationalStock = useCallback(async (force = false) => {
    if (!force && operationalStock !== null) return;
    const res = await listDistributorOperationalStockAction();
    if (res.ok) setOperationalStock(res.data);
  }, [operationalStock]);

  const selectTab = useCallback((nextTab: DistributorWorkspaceTab) => {
    setActiveTab(nextTab);
    if (nextTab === 'received') void loadReceived();
    if (nextTab === 'sent') void loadSent();
  }, [loadReceived, loadSent]);

  const reloadActiveTab = useCallback(() => {
    if (activeTab === 'received') void loadReceived(true);
    if (activeTab === 'sent') void loadSent(true);
    void ensureOperationalStock(true);
  }, [activeTab, loadReceived, loadSent, ensureOperationalStock]);

  return {
    activeTab, operationalStock, receivedRequests, sentRequests,
    isLoadingTab, tabError, selectTab, reloadActiveTab, ensureOperationalStock, ensureReceivedRequests,
  };
}
