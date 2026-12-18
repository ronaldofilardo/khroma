import Link from 'next/link';

export type FaturamentoTab = 'visao-geral' | 'ativacoes' | 'fechamento' | 'carteira';

export function FaturamentoTabsNav({
  activeTab,
  period,
  pendingActivations,
  openDisputes,
  readyReports,
}: {
  readonly activeTab: FaturamentoTab;
  readonly period?: string;
  readonly pendingActivations: number;
  readonly openDisputes: number;
  readonly readyReports: number;
}) {
  const periodParam = period ? `&period=${encodeURIComponent(period)}` : '';
  const tabs: readonly { readonly key: FaturamentoTab; readonly label: string; readonly count?: number }[] = [
    { key: 'visao-geral', label: 'Integradores & Saúde' },
    { key: 'ativacoes', label: 'Ativações (1ªs Licenças)', count: pendingActivations },
    { key: 'fechamento', label: 'Fechamento & Acertos', count: openDisputes + readyReports },
    { key: 'carteira', label: 'Carteira & Repasses' },
  ];

  return (
    <nav aria-label="Seções da Central de Faturamento" className="flex flex-wrap gap-2 border-b border-[var(--color-border-subtle)] pb-2">
      {tabs.map((tab) => {
        const selected = activeTab === tab.key;
        return (
          <Link
            key={tab.key}
            href={`/painel/faturamento?tab=${tab.key}${periodParam}`}
            aria-current={selected ? 'page' : undefined}
            className={
              selected
                ? 'rounded-md bg-[var(--accent-brand)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-brand-contrast)]'
                : 'rounded-md border border-[var(--border-default)] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
            }
          >
            {tab.label}
            {tab.count !== undefined && tab.count > 0 && (
              <span className="ml-1.5 rounded-full bg-black/15 px-1.5 py-0.5 text-[10px]">{tab.count}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
