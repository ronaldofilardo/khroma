'use client';

export type IntegratorWorkspaceTab = 'consolidated' | 'stock';

type Props = {
  readonly activeTab: IntegratorWorkspaceTab;
  readonly onSelectTab: (tab: IntegratorWorkspaceTab) => void;
};

const TABS: readonly { readonly key: IntegratorWorkspaceTab; readonly label: string }[] = [
  { key: 'consolidated', label: 'Visão Consolidada' },
  { key: 'stock', label: 'Estoque & Pedidos' },
];

export function IntegratorWorkspaceTabs({ activeTab, onSelectTab }: Props) {
  return (
    <div
      role="tablist"
      aria-label="Seções de equipamentos"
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
            id={`int-tab-${tab.key}`}
            type="button"
            role="tab"
            aria-selected={isSelected}
            aria-controls={`int-panel-${tab.key}`}
            onClick={() => onSelectTab(tab.key)}
            className={`-mb-px inline-flex items-center gap-2 border-b-2 px-3 py-2.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-brand)] ${tabClass}`}
          >
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
