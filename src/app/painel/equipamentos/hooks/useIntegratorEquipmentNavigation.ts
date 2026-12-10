'use client';

import { useState } from 'react';
import type { IntegratorTabKey } from '../components/IntegratorEquipamentosTabs';

export function useIntegratorEquipmentNavigation() {
  const [activeTab, setActiveTab] = useState<IntegratorTabKey>('transito');
  const [stockSearchQuery, setStockSearchQuery] = useState('');
  const [requestSearchQuery, setRequestSearchQuery] = useState('');
  const [highlightedRequestCode, setHighlightedRequestCode] = useState<string | null>(null);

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
