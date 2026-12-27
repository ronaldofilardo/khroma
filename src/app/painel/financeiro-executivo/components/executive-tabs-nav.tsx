import Link from 'next/link';

export type ExecutiveTab = 'resumo' | 'comodato' | 'simulador';

const EXECUTIVE_TABS: readonly { readonly key: ExecutiveTab; readonly label: string }[] = [
  { key: 'resumo', label: 'Resumo Executivo' },
  { key: 'comodato', label: 'Comodato & Margens' },
  { key: 'simulador', label: 'Simulador Mensal' },
];

export function ExecutiveTabsNav({
  activeTab,
  period,
}: {
  readonly activeTab: ExecutiveTab;
  readonly period: string;
}) {
  return (
    <nav
      aria-label="Seções do Dashboard Financeiro Executivo"
      className="flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-2"
    >
      {EXECUTIVE_TABS.map((tab) => {
        const isActive = activeTab === tab.key;
        return (
          <Link
            key={tab.key}
            href={`/painel/financeiro-executivo?tab=${tab.key}&period=${encodeURIComponent(period)}`}
            aria-current={isActive ? 'page' : undefined}
            className={
              isActive
                ? 'rounded-[var(--radius-sm)] bg-[var(--accent-brand)] px-3 py-1.5 text-sm font-medium text-[var(--accent-brand-contrast)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-brand)]'
                : 'rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-card)] px-3 py-1.5 text-sm font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-brand)]'
            }
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
