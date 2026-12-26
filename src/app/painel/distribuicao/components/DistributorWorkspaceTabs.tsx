'use client';

export type DistributorWorkspaceTab = 'consolidated' | 'stock' | 'received' | 'sent';

type Props = {
  readonly activeTab: DistributorWorkspaceTab;
  readonly onSelectTab: (tab: DistributorWorkspaceTab) => void;
};

const TABS: readonly { readonly key: DistributorWorkspaceTab; readonly label: string }[] = [
  { key: 'consolidated', label: 'Visão Consolidada' },
  { key: 'stock', label: 'Estoque & Rastreamento' },
  { key: 'received', label: 'Pedidos de Integradores' },
  { key: 'sent', label: 'Meus Pedidos ao Suporte' },
];

export function DistributorWorkspaceTabs({ activeTab, onSelectTab }: Props) {
  return (
    <div
      role="tablist"
      aria-label="Seções de distribuição"
      className="flex flex-wrap gap-1 border-b border-[var(--color-border-subtle)]"
    >
      {TABS.map((tab) => {
        const isSelected = activeTab === tab.key;
        const tabClass = isSelected
          ? 'border-[var(--accent-brand)] text-[var(--color-text-primary)] font-bold'
          : 'border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] font-medium';
        return (
          <button
            key={tab.key}
            id={`dist-tab-${tab.key}`}
            type="button"
            role="tab"
            aria-selected={isSelected}
            aria-controls={`dist-panel-${tab.key}`}
            onClick={() => onSelectTab(tab.key)}
            className={`-mb-px inline-flex items-center gap-2 border-b-2 px-3 py-2.5 text-xs transition-colors ${tabClass}`}
          >
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
