'use client';

export type IntegratorTabKey = 'transito' | 'estoque' | 'instalados' | 'solicitacoes';

type TabOption = {
  readonly key: IntegratorTabKey;
  readonly label: string;
  readonly count: number;
  readonly isPendingAlert?: boolean;
};

type TabsProps = {
  readonly activeTab: IntegratorTabKey;
  readonly onSelectTab: (tab: IntegratorTabKey) => void;
  readonly inTransitCount: number;
  readonly stockCount: number;
  readonly installedCount: number;
  readonly requestsCount: number;
  readonly pendingRequestsCount: number;
};

export function IntegratorEquipamentosTabs({
  activeTab,
  onSelectTab,
  inTransitCount,
  stockCount,
  installedCount,
  requestsCount,
  pendingRequestsCount,
}: TabsProps) {
  const options: readonly TabOption[] = [
    {
      key: 'transito',
      label: '1. Cargas em Trânsito',
      count: inTransitCount,
      isPendingAlert: inTransitCount > 0,
    },
    { key: 'estoque', label: '2. Estoque em Mãos', count: stockCount },
    { key: 'instalados', label: '3. Instalados em Contas', count: installedCount },
    {
      key: 'solicitacoes',
      label: '4. Solicitações de Remessa',
      count: requestsCount,
      isPendingAlert: pendingRequestsCount > 0,
    },
  ];

  return (
    <div className="border-b border-[var(--color-border-subtle)] pb-px">
      <nav role="tablist" aria-label="Abas de Gestão de Equipamentos" className="flex gap-2 overflow-x-auto">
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
