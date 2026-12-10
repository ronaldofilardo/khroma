'use client';

import { useState } from 'react';
import type { IntegratorTabKey } from '../components/IntegratorEquipamentosTabs';

type NavigationDefaults = {
  readonly initialTab?: IntegratorTabKey;
  readonly initialRequestCode?: string | null;
};

export function useIntegratorEquipmentNavigation({
  initialTab,
  initialRequestCode = null,
}: NavigationDefaults = {}) {
  const [activeTab, setActiveTab] = useState<IntegratorTabKey>(
    initialTab ?? (initialRequestCode ? 'solicitacoes' : 'transito'),
  );
  const [stockSearchQuery, setStockSearchQuery] = useState('');
  const [requestSearchQuery, setRequestSearchQuery] = useState('');
  const [highlightedRequestCode, setHighlightedRequestCode] = useState<string | null>(initialRequestCode);

  const selectTab = (tab: IntegratorTabKey) => {
    setActiveTab(tab);
    if (tab !== 'solicitacoes') {
      setHighlightedRequestCode(null);
    }
  };

  const navigateToRequest = (code: string) => {
    setRequestSearchQuery('');
    setHighlightedRequestCode(code);
    setActiveTab('solicitacoes');
  };

  const navigateToStockByRequest = (code: string) => {
    setStockSearchQuery(code);
    setHighlightedRequestCode(null);
    setActiveTab('estoque');
  };

  return {
    activeTab,
    stockSearchQuery,
    requestSearchQuery,
    highlightedRequestCode,
    selectTab,
    setStockSearchQuery,
    setRequestSearchQuery,
    navigateToRequest,
    navigateToStockByRequest,
  };
}
