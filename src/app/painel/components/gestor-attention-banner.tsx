import Link from 'next/link';
import type { GestorAttentionCounts } from '@/modules/billing/server/gestor-health-read-service';
import { Heading } from '@/design-system/typography/heading';

type AttentionLink = {
  readonly key: string;
  readonly count: number;
  readonly label: string;
  readonly href: string;
  readonly critical: boolean;
};

export function GestorAttentionBanner({ attention }: { readonly attention: GestorAttentionCounts }) {
  const entries: readonly AttentionLink[] = [
    {
      key: 'bloqueados',
      count: attention.blockedIntegratorsCount,
      label: 'integrador(es) bloqueado(s)',
      href: '/painel/saude-financeira?filtro=bloqueado',
      critical: true,
    },
    {
      key: 'fechamento',
      count: attention.overdueClosingsCount,
      label: 'fechamento(s) atrasado(s)',
      href: '/painel/saude-financeira?filtro=fechamento_atrasado',
      critical: true,
    },
    {
      key: 'asaas',
      count: attention.asaasAttentionCount,
      label: 'Asaas pendente ou com erro',
      href: '/painel/saude-financeira?filtro=asaas_atencao',
      critical: false,
    },
    {
      key: 'clientes30',
      count: attention.consumersOver30DaysCount,
      label: 'cliente(s) com atraso > 30 dias',
      href: '/painel/saude-financeira?aba=clientes&filtro=atraso_30_mais',
      critical: true,
    },
    {
      key: 'contestacoes',
      count: attention.openDisputesCount,
      label: 'contestação(ões) aberta(s)',
      href: '/painel/contestacoes',
      critical: false,
    },
    {
      key: 'leads',
      count: attention.unassignedLeadsCount,
      label: 'lead(s) sem delegação',
      href: '/painel/meus-leads',
      critical: false,
    },
  ].filter((entry) => entry.count > 0);

  if (entries.length === 0) {
    return (
      <section
        aria-label="Alertas da carteira"
        className="rounded-[var(--radius-lg)] border border-[var(--status-active-border)] bg-[var(--status-active-surface)] px-4 py-3 text-xs font-medium text-[var(--status-active-text)]"
      >
        Carteira em dia — nenhum alerta crítico no momento.
      </section>
    );
  }

  return (
    <section
      aria-label="Precisa de atenção agora"
      className="rounded-[var(--radius-lg)] border border-[var(--status-pending-border)] bg-[var(--surface-card)] p-4"
    >
      <Heading as="h2" variant="eyebrow" className="mb-2.5">
        Precisa de atenção agora
      </Heading>
      <div className="flex flex-wrap gap-2">
        {entries.map((entry) => (
          <Link
            key={entry.key}
            href={entry.href}
            className={`inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border px-3 py-1.5 text-xs font-semibold transition-opacity hover:opacity-85 ${
              entry.critical
                ? 'border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]'
                : 'border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] text-[var(--status-pending-text)]'
            }`}
          >
            <span className="tabular-nums font-extrabold">{entry.count}</span>
            <span>{entry.label}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
