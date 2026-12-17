'use client';

export type DistributorWorkspaceTab = 'stock' | 'received' | 'sent';

type Props = {
  readonly activeTab: DistributorWorkspaceTab;
  readonly stockTotalCount: number;
  readonly pendingReceivedCount: number;
  readonly receivedTotalCount: number;
  readonly openSentCount: number;
  readonly sentTotalCount: number;
  readonly onSelectTab: (tab: DistributorWorkspaceTab) => void;
};

export function DistributorWorkspaceTabs({
  activeTab, stockTotalCount, pendingReceivedCount, receivedTotalCount,
  openSentCount, sentTotalCount, onSelectTab,
}: Props) {
  const tabs: readonly {
    readonly key: DistributorWorkspaceTab;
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
      key: 'received',
      label: 'Pedidos de Integradores',
      badgeText: pendingReceivedCount > 0 ? `${pendingReceivedCount} pendente(s)` : String(receivedTotalCount),
      badgeClass:
        pendingReceivedCount > 0
          ? 'border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] text-[var(--status-pending-text)]'
          : 'bg-[var(--color-surface-subtle)] text-[var(--color-text-secondary)]',
    },
    {
      key: 'sent',
      label: 'Meus Pedidos ao Suporte',
      badgeText: openSentCount > 0 ? `${openSentCount} em aberto` : String(sentTotalCount),
      badgeClass:
        openSentCount > 0
          ? 'bg-[var(--status-info-surface)] text-[var(--status-info-text)]'
          : 'bg-[var(--color-surface-subtle)] text-[var(--color-text-secondary)]',
    },
  ];

  return (
    <div
      role="tablist"
      aria-label="Seções de distribuição"
      className="flex flex-wrap gap-1 border-b border-[var(--color-border-subtle)]"
    >
      {tabs.map((tab) => {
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
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${tab.badgeClass}`}>
              {tab.badgeText}
            </span>
          </button>
        );
      })}
    </div>
  );
}
