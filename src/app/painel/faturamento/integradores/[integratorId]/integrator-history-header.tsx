import Link from 'next/link';
import { Heading } from '@/design-system/typography/heading';
import type { IntegratorHistoryHeader } from '@/modules/billing/server/integrator-history-types';

const STATUS_TEXT: Readonly<Record<string, string>> = {
  ACTIVE: 'Ativo',
  SUSPENDED: 'Suspenso',
  DEPARTED: 'Afastado',
  CUSTODY_ACTIVE: 'Custódia (Ativo)',
  CUSTODY_DEPARTED: 'Custódia (Afastado)',
};

export function IntegratorHistoryHeaderCard({ header }: { readonly header: IntegratorHistoryHeader }) {
  return (
    <div className="flex flex-col gap-3">
      <Link href="/painel/faturamento?tab=visao-geral" className="text-xs text-[var(--accent-brand-text)] underline">
        Voltar para Central de Faturamento
      </Link>
      <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-strong)] bg-[var(--color-surface-subtle)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <Heading as="h1" variant="h2">{header.name}</Heading>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Gestor: <strong>{header.managerName ?? 'Custódia Direta SUPORTE'}</strong> ·{' '}
              Fechamento:{' '}
              <strong>{header.settlementDay !== null ? `Dia ${header.settlementDay}` : 'Sem dia cadastrado'}</strong>
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-semibold">
            <span className="rounded bg-[var(--surface-inset)] px-2 py-1">
              {STATUS_TEXT[header.operationalStatus] ?? header.operationalStatus}
            </span>
            {header.isBlocked && (
              <span className="rounded bg-[var(--status-danger-surface)] px-2 py-1 text-[var(--status-danger-text)]">
                Bloqueado (Inadimplência)
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
