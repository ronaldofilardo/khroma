'use client';

export type StockWorkspaceTab = 'stock' | 'batches' | 'dispatch';

type Props = {
  readonly activeTab: StockWorkspaceTab;
  readonly stockTotalCount: number;
  readonly openBatchesCount: number;
  readonly pendingDispatchCount: number;
  readonly onSelectTab: (tab: StockWorkspaceTab) => void;
};

export function StockWorkspaceTabs({
  activeTab, stockTotalCount, openBatchesCount, pendingDispatchCount, onSelectTab,
}: Props) {
  const tabs: readonly {
    readonly key: StockWorkspaceTab;
    readonly label: string;
    readonly badgeText: string;
    readonly badgeClass: string;
  }[] = [
    {
      key: 'stock',
      label: 'Estoque & Rastreamento',
      badgeText: String(stockTotalCount),
      badgeClass: 'bg-[var(--color-surface-subtle)] text-[var(--color-text-secondary)]',
    },
    {
      key: 'batches',
      label: 'Lotes em Aberto',
      badgeText: String(openBatchesCount),
      badgeClass: 'bg-[var(--color-surface-subtle)] text-[var(--color-text-secondary)]',
    },
    {
      key: 'dispatch',
      label: 'Expedição & Comodato',
      badgeText: String(pendingDispatchCount),
      badgeClass:
        pendingDispatchCount > 0
          ? 'border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] text-[var(--status-pending-text)]'
          : 'bg-[var(--color-surface-subtle)] text-[var(--color-text-secondary)]',
    },
  ];

  return (
    <div
      role="tablist"
      aria-label="Seções de gestão de estoque"
      className="flex flex-wrap gap-1 border-b border-[var(--color-border-subtle)]"
    >
      {tabs.map((tab) => {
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
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${tab.badgeClass}`}>
              {tab.badgeText}
            </span>
          </button>
        );
      })}
    </div>
  );
}
