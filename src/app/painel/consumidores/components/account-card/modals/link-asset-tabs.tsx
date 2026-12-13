'use client';

import type { LinkAssetModalState } from '@/app/painel/consumidores/types/account-card';

/** Abas do modal Equipamentos & Serviços. */
export function LinkAssetTabs({
  activeTab,
  setActiveTab,
  productCount,
}: {
  readonly activeTab: LinkAssetModalState['activeTab'];
  readonly setActiveTab: (tab: LinkAssetModalState['activeTab']) => void;
  readonly productCount: number;
}) {
  const tabs = [
    { id: 'kit' as const, label: 'Kit persistente' },
    { id: 'catalog' as const, label: `Catálogo Homologado (${productCount})` },
    { id: 'services' as const, label: '+ Adicionar Serviços' },
    { id: 'non-khroma' as const, label: '+ Novo Equipamento Não Khroma' },
  ];

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border-default)] pb-2">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => setActiveTab(tab.id)}
          className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
            activeTab === tab.id
              ? tab.id === 'non-khroma'
                ? 'bg-[var(--status-pending-text)] text-[var(--text-inverse)]'
                : 'bg-[var(--color-primary)] text-[var(--accent-brand-contrast)]'
              : 'text-[var(--text-secondary)] hover:bg-[var(--surface-inset)] hover:text-[var(--text-primary)]'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
