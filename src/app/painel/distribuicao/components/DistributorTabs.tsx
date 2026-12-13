'use client';

export type DistributorTabKey = 'transito' | 'estoque' | 'campo' | 'solicitacoes';

type TabOption = {
  readonly key: DistributorTabKey;
  readonly label: string;
  readonly count: number;
  readonly isPendingAlert?: boolean;
};

type TabsProps = {
  readonly activeTab: DistributorTabKey;
  readonly onSelectTab: (tab: DistributorTabKey) => void;
  readonly inTransitCount: number;
  readonly readyStockCount: number;
  readonly fieldStockCount: number;
  readonly pendingRequestsCount: number;
};

export function DistributorTabs({
  activeTab,
  onSelectTab,
  inTransitCount,
  readyStockCount,
  fieldStockCount,
  pendingRequestsCount,
}: TabsProps) {
  const options: readonly TabOption[] = [
    {
      key: 'transito',
      label: '1. Cargas em Trânsito',
      count: inTransitCount,
      isPendingAlert: inTransitCount > 0,
    },
    { key: 'estoque', label: '2. Estoque Disponível & Despacho', count: readyStockCount },
    { key: 'campo', label: '3. Rastreabilidade em Campo', count: fieldStockCount },
    {
      key: 'solicitacoes',
      label: '4. Solicitações de Remessa',
      count: pendingRequestsCount,
      isPendingAlert: pendingRequestsCount > 0,
    },
  ];

  return (
    <div className="border-b border-[var(--color-border-subtle)] pb-px">
      <nav role="tablist" aria-label="Abas de Distribuição e Custódia" className="flex gap-2 overflow-x-auto">
        {options.map((option) => {
          const isActive = activeTab === option.key;
          return (
            <button
              key={option.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectTab(option.key)}
              className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                isActive
                  ? 'border-[var(--status-info-border)] text-[var(--status-info-text)] font-bold'
                  : 'border-transparent text-[var(--color-text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              <span>{option.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  option.isPendingAlert
                    ? 'bg-[var(--status-pending-surface)] text-[var(--status-pending-text)] border border-[var(--status-pending-border)]'
                    : isActive
                      ? 'bg-[var(--status-info-surface)] text-[var(--status-info-text)]'
                      : 'bg-[var(--color-surface-subtle)] text-[var(--color-text-secondary)]'
                }`}
              >
                {option.count}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
