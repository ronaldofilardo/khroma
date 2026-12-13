'use client';

export type StockTabKey = 'lotes' | 'despacho' | 'inventario' | 'solicitacoes';

type TabOption = {
  readonly key: StockTabKey;
  readonly label: string;
  readonly count: number;
  readonly isPendingAlert?: boolean;
};

type TabsProps = {
  readonly activeTab: StockTabKey;
  readonly onSelectTab: (tab: StockTabKey) => void;
  readonly batchesCount: number;
  readonly distributorPendingCount: number;
  readonly inventoryCount: number;
  readonly pendingRequestsCount: number;
};

export function StockManagementTabs({
  activeTab,
  onSelectTab,
  batchesCount,
  distributorPendingCount,
  inventoryCount,
  pendingRequestsCount,
}: TabsProps) {
  const options: readonly TabOption[] = [
    { key: 'lotes', label: '1. Lotes de Entrada', count: batchesCount },
    {
      key: 'despacho',
      label: '2. Despacho p/ Distribuidores',
      count: distributorPendingCount,
      isPendingAlert: distributorPendingCount > 0,
    },
    { key: 'inventario', label: '3. Inventário Global', count: inventoryCount },
    {
      key: 'solicitacoes',
      label: '4. Solicitações de Remessa',
      count: pendingRequestsCount,
      isPendingAlert: pendingRequestsCount > 0,
    },
  ];

  return (
    <div className="border-b border-[var(--color-border-subtle)] pb-px">
      <nav role="tablist" aria-label="Abas de Gestão Central de Estoque" className="flex gap-2 overflow-x-auto">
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
