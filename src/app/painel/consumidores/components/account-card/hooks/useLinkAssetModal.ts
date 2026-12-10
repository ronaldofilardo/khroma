'use client';

import { useState, useCallback } from 'react';
import type { LinkAssetModalState } from '@/app/painel/consumidores/types/account-card';

const INITIAL_STATE: LinkAssetModalState = {
  activeTab: 'kit',
  selectedProductId: '',
  serialNumberInput: '',
  descriptionInput: '',
  selectedServiceIds: [],
};

/** Estado de seleção de aba e campos do composer inline de equipamentos/serviços. */
export function useLinkAssetModal() {
  const [state, setState] = useState<LinkAssetModalState>(INITIAL_STATE);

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

  const reset = useCallback(() => {
    setState((prev) => ({ ...INITIAL_STATE, activeTab: prev.activeTab }));
  }, []);

  return {
    state,
    setActiveTab,
    setSelectedProductId,
    setSerialNumberInput,
    setDescriptionInput,
    setSelectedServiceIds,
    reset,
  };
}
