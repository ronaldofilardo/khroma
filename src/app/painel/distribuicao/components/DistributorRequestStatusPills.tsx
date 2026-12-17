'use client';

export type RequestStatusTab = 'pending' | 'escalated' | 'history';

type Props = {
  readonly activeTab: RequestStatusTab;
  readonly pendingCount: number;
  readonly escalatedCount: number;
  readonly historyCount: number;
  readonly onSelect: (tab: RequestStatusTab) => void;
};

export function DistributorRequestStatusPills({
  activeTab, pendingCount, escalatedCount, historyCount, onSelect,
}: Props) {
  const pills: readonly { readonly key: RequestStatusTab; readonly label: string }[] = [
    { key: 'pending', label: `Pendentes (${pendingCount})` },
    { key: 'escalated', label: `Aguardando Suporte (${escalatedCount})` },
    { key: 'history', label: `Histórico Resolvido (${historyCount})` },
  ];

  return (
    <div
      role="tablist"
      aria-label="Status das solicitações"
      className="mb-4 flex flex-wrap items-center gap-2 border-b border-[var(--color-border-subtle)] pb-3"
    >
      {pills.map((pill) => {
        const isSelected = activeTab === pill.key;
        const pillClass = isSelected
          ? 'border-[var(--accent-brand)] bg-[var(--accent-brand)] text-[var(--accent-brand-contrast)]'
          : 'border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]';
        return (
          <button
            key={pill.key}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onSelect(pill.key)}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${pillClass}`}
          >
            {pill.label}
          </button>
        );
      })}
    </div>
  );
}
