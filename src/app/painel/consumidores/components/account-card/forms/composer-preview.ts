'use client';

import { useEffect, useRef } from 'react';
import type { ActivationPriceRow } from './ActivationPriceSummary';

export type ComposerPreviewData = {
  readonly dueNow: number | null;
  readonly dueLabel: string;
  readonly rows: readonly ActivationPriceRow[];
  readonly notice: string;
  readonly equipmentAmount: number;
  readonly servicesAmount: number;
  readonly crmAmount: number;
  readonly showIncludeProducts: boolean;
  readonly disabled: boolean;
};

export const EMPTY_COMPOSER_PREVIEW: ComposerPreviewData = {
  dueNow: 0,
  dueLabel: 'Valor estimado da 1ª licença',
  rows: [
    { label: 'Equipamentos', amount: 0, detail: 'Selecione os equipamentos ou serviços abaixo.' },
    { label: 'Serviços', amount: 0, detail: 'Licenças mensais selecionadas.' },
    { label: 'Licença básica CRM', amount: 0, detail: 'Aplicada automaticamente quando houver item faturável.' },
  ],
  notice: '',
  equipmentAmount: 0,
  servicesAmount: 0,
  crmAmount: 0,
  showIncludeProducts: true,
  disabled: false,
};

/** Sincroniza o preview da aba ativa com o painel superior evitando loops de renderização. */
export function useSyncComposerPreview(
  preview: ComposerPreviewData,
  onPreviewChange?: (data: ComposerPreviewData) => void,
) {
  const lastSignatureRef = useRef('');

  useEffect(() => {
    if (!onPreviewChange) return;
    const signature = JSON.stringify(preview);
    if (signature === lastSignatureRef.current) return;
    lastSignatureRef.current = signature;
    onPreviewChange(preview);
  }, [preview, onPreviewChange]);
}
