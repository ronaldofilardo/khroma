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

export type LinkAssetPreset = {
  readonly activeTab?: LinkAssetModalState['activeTab'];
  readonly selectedProductId?: string;
  readonly serialNumberInput?: string;
};

/** Estado de seleção de aba e campos do composer inline de equipamentos/serviços. */
export function useLinkAssetModal(preset?: LinkAssetPreset) {
  const [state, setState] = useState<LinkAssetModalState>(() => ({
    ...INITIAL_STATE,
    ...(preset?.activeTab ? { activeTab: preset.activeTab } : {}),
    ...(preset?.selectedProductId ? { selectedProductId: preset.selectedProductId } : {}),
    ...(preset?.serialNumberInput ? { serialNumberInput: preset.serialNumberInput } : {}),
  }));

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
