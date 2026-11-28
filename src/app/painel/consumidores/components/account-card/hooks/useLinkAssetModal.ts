'use client';

import { useState, useCallback } from 'react';
import type { LinkAssetModalState } from '@/app/painel/consumidores/types/account-card';

const INITIAL_STATE: LinkAssetModalState = {
  activeTab: 'combo',
  selectedProductId: '',
  serialNumberInput: '',
  descriptionInput: '',
  selectedServiceIds: [],
};

export function useLinkAssetModal() {
  const [state, setState] = useState<LinkAssetModalState>(INITIAL_STATE);
  const [isOpen, setIsOpen] = useState(false);

  const open = useCallback(() => {
    setState(INITIAL_STATE);
    setIsOpen(true);
  }, []);

  const close = useCallback(() => {
    setIsOpen(false);
    setState(INITIAL_STATE);
  }, []);

  const setActiveTab = useCallback((tab: LinkAssetModalState['activeTab']) => {
    setState((prev) => ({ ...prev, activeTab: tab }));
  }, []);

  const setSelectedProductId = useCallback((productId: string) => {
    setState((prev) => ({ ...prev, selectedProductId: productId, selectedServiceIds: [] }));
  }, []);

  const setSerialNumberInput = useCallback((value: string) => {
    setState((prev) => ({ ...prev, serialNumberInput: value }));
  }, []);

  const setDescriptionInput = useCallback((value: string) => {
    setState((prev) => ({ ...prev, descriptionInput: value }));
  }, []);

  const setSelectedServiceIds = useCallback((ids: string[]) => {
    setState((prev) => ({ ...prev, selectedServiceIds: ids }));
  }, []);

  const toggleServiceId = useCallback((serviceId: string) => {
    setState((prev) => ({
      ...prev,
      selectedServiceIds: prev.selectedServiceIds.includes(serviceId)
        ? prev.selectedServiceIds.filter((id) => id !== serviceId)
        : [...prev.selectedServiceIds, serviceId],
    }));
  }, []);

  const reset = useCallback(() => {
    setState(INITIAL_STATE);
  }, []);

  return {
    state,
    isOpen,
    open,
    close,
    setActiveTab,
    setSelectedProductId,
    setSerialNumberInput,
    setDescriptionInput,
    setSelectedServiceIds,
    toggleServiceId,
    reset,
  };
}