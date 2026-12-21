import Link from 'next/link';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import type { GestorIntegratorDetailHealthDto } from '@/modules/billing/server/gestor-health-read-service';
import {
  AsaasConnectionBadge,
  ClosingHealthBadge,
  SemaphoreBadge,
  formatUpdatedAtPtBr,
} from '@/app/painel/components/gestor-health-semaphore-badge';

export function IntegratorHealthTab({
  detail,
}: {
  readonly detail: GestorIntegratorDetailHealthDto;
}) {
  const { integrator, evolution6Months } = detail;

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Heading as="h2" variant="h3">Conexão Asaas</Heading>
            <AsaasConnectionBadge state={integrator.connectionState} />
          </div>
          <Text tone="secondary" className="mt-2 text-xs">
            Última revisão feita pelo integrador:{' '}
            <strong>{integrator.lastSyncAt ? formatUpdatedAtPtBr(integrator.lastSyncAt) : 'Nunca revisado'}</strong>
          </Text>
          {integrator.isSyncStale && (
            <p className="mt-2 text-xs font-medium text-[var(--status-pending-text)]">
              Revisão antiga (&gt; 7 dias). Oriente o integrador a atualizar no painel financeiro dele.
            </p>
          )}
          {integrator.asaasEnabled && (
            <div className="mt-3">
              <Link
                href={`/painel/faturamento/integradores/${integrator.integratorId}/asaas`}
                className="text-xs font-semibold text-[var(--accent-brand-text)] hover:underline"
              >
                Abrir onboarding assistido Asaas →
              </Link>
            </div>
          )}
        </section>

        <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Heading as="h2" variant="h3">Situação Geral</Heading>
            <SemaphoreBadge semaphore={integrator.semaphore} />
          </div>
          <div className="mt-3 flex flex-col gap-1.5 text-xs text-[var(--text-secondary)]">
            <span>Fechamento SUPORTE: <ClosingHealthBadge status={integrator.closingStatus} /></span>
            <span>Parcelas em atraso: <strong>{integrator.overdueTotalCount}</strong> (1–30d: {integrator.overdue1to30Count} · 31–60d: {integrator.overdue31to60Count} · &gt;60d: {integrator.overdue60PlusCount})</span>
            <span>Contestações abertas: <strong>{integrator.openDisputesCount}</strong></span>
          </div>
        </section>
      </div>

      <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-5">
        <Heading as="h2" variant="h3" className="mb-3">
          Evolução dos últimos 6 meses (sem valores)
        </Heading>
        <div className="overflow-x-auto rounded border border-[var(--border-subtle)]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] font-medium text-[var(--text-muted)]">
              <tr>
                <th className="p-3">Competência</th>
                <th className="p-3">Adimplência (qtd.)</th>
                <th className="p-3">Taxa (%)</th>
                <th className="p-3">Fechamento SUPORTE</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {evolution6Months.map((point) => (
                <tr key={point.period}>
                  <td className="p-3 font-medium tabular-nums">{point.period}</td>
                  <td className="p-3 tabular-nums">
                    {point.totalCount === 0 ? 'Sem parcelas' : `${point.paidCount} de ${point.totalCount} pagas`}
                  </td>
                  <td className="p-3 tabular-nums">{point.ratePercent === null ? '—' : `${point.ratePercent}%`}</td>
                  <td className="p-3">
                    {point.closingStatus ? <ClosingHealthBadge status={point.closingStatus} /> : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
