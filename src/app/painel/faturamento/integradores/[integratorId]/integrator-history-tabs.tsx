import Link from 'next/link';
import type { IntegratorHistoryHeader, IntegratorHistoryTab } from '@/modules/billing/server/integrator-history-types';

export function IntegratorHistoryTabs({
  integratorId,
  activeTab,
  counts,
  page,
  totalPages,
}: {
  readonly integratorId: string;
  readonly activeTab: IntegratorHistoryTab;
  readonly counts: IntegratorHistoryHeader['counts'];
  readonly page: number;
  readonly totalPages: number;
}) {
  const tabs: readonly { readonly key: IntegratorHistoryTab; readonly label: string; readonly count: number }[] = [
    { key: 'auditoria', label: 'Linha do Tempo (Auditoria)', count: counts.auditoria },
    { key: 'ativacoes', label: '1ªs Licenças (Ativações)', count: counts.ativacoes },
    { key: 'fechamentos', label: 'Fechamentos & Contestações', count: counts.fechamentos },
    { key: 'cobrancas', label: 'Cobranças & Comodato', count: counts.cobrancas },
    { key: 'bloqueios', label: 'Bloqueios', count: counts.bloqueios },
    { key: 'equipamentos', label: 'Equipamentos', count: counts.equipamentos },
  ];
  const basePath = `/painel/faturamento/integradores/${integratorId}`;

  return (
    <div className="flex flex-col gap-3">
      <nav aria-label="Categorias do histórico" className="flex flex-wrap gap-2 border-b border-[var(--color-border-subtle)] pb-2">
        {tabs.map((tab) => (
          <Link
            key={tab.key}
            href={`${basePath}?historyTab=${tab.key}`}
            className={
              activeTab === tab.key
                ? 'rounded bg-[var(--accent-brand)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-brand-contrast)]'
                : 'rounded border border-[var(--border-default)] px-3 py-1.5 text-xs text-[var(--text-secondary)]'
            }
          >
            {tab.label} ({tab.count})
          </Link>
        ))}
      </nav>

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-3 text-xs">
          {page > 1 && (
            <Link href={`${basePath}?historyTab=${activeTab}&page=${page - 1}`} className="underline">
              Anterior
            </Link>
          )}
          <span>Página {page} de {totalPages}</span>
          {page < totalPages && (
            <Link href={`${basePath}?historyTab=${activeTab}&page=${page + 1}`} className="underline">
              Próxima
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
