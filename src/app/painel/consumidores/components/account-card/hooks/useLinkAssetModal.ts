'use client';

import { useState, useCallback, useEffect } from 'react';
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
  readonly descriptionInput?: string;
};

function mergePreset(prev: LinkAssetModalState, preset: LinkAssetPreset): LinkAssetModalState {
  const nextProduct = preset.selectedProductId ?? prev.selectedProductId;
  const nextSerial = preset.serialNumberInput ?? prev.serialNumberInput;
  const nextDescription =
    preset.descriptionInput && (!prev.descriptionInput.trim() || prev.serialNumberInput !== nextSerial)
      ? preset.descriptionInput
      : prev.descriptionInput;
  return {
    ...prev,
    ...(preset.activeTab ? { activeTab: preset.activeTab } : {}),
    selectedProductId: nextProduct,
    serialNumberInput: nextSerial,
    descriptionInput: nextDescription,
    selectedServiceIds: nextProduct !== prev.selectedProductId ? [] : prev.selectedServiceIds,
  };
}

/** Estado de seleção de aba e campos do composer inline de equipamentos/serviços. */
export function useLinkAssetModal(preset?: LinkAssetPreset) {
  const [state, setState] = useState<LinkAssetModalState>(() => (preset ? mergePreset(INITIAL_STATE, preset) : INITIAL_STATE));
  const presetTab = preset?.activeTab;
  const presetProductId = preset?.selectedProductId;
  const presetSerial = preset?.serialNumberInput;
  const presetDescription = preset?.descriptionInput;

  useEffect(() => {
    if (!presetTab && !presetProductId && !presetSerial && !presetDescription) return;
    setState((prev) =>
      mergePreset(prev, {
        activeTab: presetTab,
        selectedProductId: presetProductId,
        serialNumberInput: presetSerial,
        descriptionInput: presetDescription,
      }),
    );
  }, [presetTab, presetProductId, presetSerial, presetDescription]);

  const applyPreset = useCallback((nextPreset: LinkAssetPreset) => {
    setState((prev) => mergePreset(prev, nextPreset));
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

  const reset = useCallback(() => {
    setState((prev) => ({ ...INITIAL_STATE, activeTab: prev.activeTab }));
  }, []);

  return {
    state, applyPreset, setActiveTab, setSelectedProductId,
    setSerialNumberInput, setDescriptionInput, setSelectedServiceIds, reset,
  };
}
