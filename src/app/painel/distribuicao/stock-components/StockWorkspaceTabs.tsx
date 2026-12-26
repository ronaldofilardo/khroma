'use client';

export type StockWorkspaceTab = 'consolidated' | 'stock' | 'batches' | 'dispatch' | 'demand';

type Props = {
  readonly activeTab: StockWorkspaceTab;
  readonly onSelectTab: (tab: StockWorkspaceTab) => void;
};

const TABS: readonly { readonly key: StockWorkspaceTab; readonly label: string }[] = [
  { key: 'consolidated', label: 'Visão Consolidada' },
  { key: 'stock', label: 'Estoque & Rastreamento' },
  { key: 'batches', label: 'Lotes' },
  { key: 'dispatch', label: 'Expedição & Comodato' },
  { key: 'demand', label: 'Demanda & Compras' },
];

export function StockWorkspaceTabs({ activeTab, onSelectTab }: Props) {
  return (
    <div
      role="tablist"
      aria-label="Seções de gestão de estoque"
      className="flex flex-wrap gap-1 border-b border-[var(--color-border-subtle)]"
    >
      {TABS.map((tab) => {
        const isSelected = activeTab === tab.key;
        const tabClass = isSelected
          ? 'border-[var(--accent-brand)] font-bold text-[var(--color-text-primary)]'
          : 'border-transparent font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]';
        return (
          <button
            key={tab.key}
            id={`stock-tab-${tab.key}`}
            type="button"
            role="tab"
            aria-selected={isSelected}
            aria-controls={`stock-panel-${tab.key}`}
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
