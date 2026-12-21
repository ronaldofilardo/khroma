import Link from 'next/link';

export type AuditoriaTab = 'eventos' | 'aceites' | 'asaas' | 'juridico';

interface AuditoriaTabsProps {
  readonly activeTab: AuditoriaTab;
  readonly eventCount: number;
  readonly pendingAcceptanceCount: number;
  readonly showAsaasTab: boolean;
}

export function AuditoriaTabs({
  activeTab,
  eventCount,
  pendingAcceptanceCount,
  showAsaasTab,
}: AuditoriaTabsProps) {
  const baseClass =
    'inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors';
  const activeClass =
    'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--accent-brand-contrast)]';
  const idleClass =
    'border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--color-text-primary)] hover:bg-[var(--surface-subtle)]';

  return (
    <nav aria-label="Abas de auditoria" className="flex flex-wrap gap-2">
      <Link
        href="/painel/auditoria?aba=eventos"
        className={`${baseClass} ${activeTab === 'eventos' ? activeClass : idleClass}`}
        aria-current={activeTab === 'eventos' ? 'page' : undefined}
      >
        Eventos do sistema ({eventCount})
      </Link>
      <Link
        href="/painel/auditoria?aba=aceites"
        className={`${baseClass} ${activeTab === 'aceites' ? activeClass : idleClass}`}
        aria-current={activeTab === 'aceites' ? 'page' : undefined}
      >
        Situação e histórico de aceites
        {pendingAcceptanceCount > 0 ? (
          <span className="rounded-full bg-[var(--status-pending-surface)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--status-pending-text)]">
            {pendingAcceptanceCount} pendente{pendingAcceptanceCount > 1 ? 's' : ''}
          </span>
        ) : null}
      </Link>
      {showAsaasTab ? (
        <>
          <Link
            href="/painel/auditoria?aba=asaas"
            className={`${baseClass} ${activeTab === 'asaas' ? activeClass : idleClass}`}
            aria-current={activeTab === 'asaas' ? 'page' : undefined}
          >
            Eventos Asaas
          </Link>
          <Link
            href="/painel/auditoria?aba=juridico"
            className={`${baseClass} ${activeTab === 'juridico' ? activeClass : idleClass}`}
            aria-current={activeTab === 'juridico' ? 'page' : undefined}
          >
            Jurídico e Menores
          </Link>
        </>
      ) : null}
    </nav>
  );
}
