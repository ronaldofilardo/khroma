'use client';

import { type ReactNode, useCallback, useState } from 'react';
import { loadIntegratorConsolidatedAction } from '@/modules/equipment/server/integrator-consolidated-action';
import type { IntegratorConsolidatedPayloadDto } from '@/modules/equipment/server/partner-consolidated-types';
import { IntegratorConsolidatedTab } from './IntegratorConsolidatedTab';
import { IntegratorWorkspaceTabs, type IntegratorWorkspaceTab } from './IntegratorWorkspaceTabs';

type Props = {
  readonly initialConsolidated: IntegratorConsolidatedPayloadDto;
  readonly initialOpenStock: boolean;
  readonly children: ReactNode;
};

export function IntegratorWorkspaceShell({
  initialConsolidated,
  initialOpenStock,
  children,
}: Props) {
  const [activeTab, setActiveTab] = useState<IntegratorWorkspaceTab>(
    initialOpenStock ? 'stock' : 'consolidated',
  );
  const [consolidated, setConsolidated] = useState(initialConsolidated);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const refreshConsolidated = useCallback(async () => {
    setIsRefreshing(true);
    setErrorMessage(null);
    const result = await loadIntegratorConsolidatedAction();
    setIsRefreshing(false);
    if (result.ok) {
      setConsolidated(result.data);
      return;
    }
    setErrorMessage(result.message);
  }, []);

  const selectTab = useCallback((nextTab: IntegratorWorkspaceTab) => {
    setActiveTab(nextTab);
    if (nextTab === 'consolidated') void refreshConsolidated();
  }, [refreshConsolidated]);

  return (
    <div className="flex flex-col gap-4">
      <IntegratorWorkspaceTabs activeTab={activeTab} onSelectTab={selectTab} />
      {errorMessage && activeTab === 'consolidated' && (
        <div role="alert" className="rounded-lg border border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] p-3 text-xs text-[var(--status-danger-text)]">
          {errorMessage}
        </div>
      )}
      <div id={`int-panel-${activeTab}`} role="tabpanel" aria-labelledby={`int-tab-${activeTab}`}>
        {activeTab === 'consolidated' ? (
          <IntegratorConsolidatedTab
            payload={consolidated}
            isRefreshing={isRefreshing}
            onRefresh={() => { void refreshConsolidated(); }}
            onOpenStock={() => selectTab('stock')}
          />
        ) : (
          children
        )}
      </div>
    </div>
  );
}
