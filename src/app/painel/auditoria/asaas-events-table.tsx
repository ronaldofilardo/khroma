import Link from 'next/link';
import { Badge } from '@/design-system/primitives/badge';
import {
  ASAAS_EVENT_OUTCOME_FILTERS,
  type AsaasEventOutcomeFilter,
  type AsaasEventRowDto,
} from '@/modules/billing/server/asaas-events-read-service';

type BadgeTone = 'neutral' | 'notice' | 'warning' | 'success' | 'danger';

const OUTCOME_TONE: Readonly<Record<string, BadgeTone>> = {
  PROCESSED: 'success',
  TEST_CONFIRMED: 'success',
  AMOUNT_MISMATCH: 'warning',
  VERIFICATION_FAILED: 'danger',
  NOT_FOUND: 'warning',
  ERROR: 'danger',
  IGNORED: 'neutral',
};

const FILTER_LABEL: Readonly<Record<AsaasEventOutcomeFilter, string>> = {
  ALL: 'Todos',
  AMOUNT_MISMATCH: 'Divergência',
  VERIFICATION_FAILED: 'Falha verificação',
  NOT_FOUND: 'Não encontrado',
  ERROR: 'Erro',
  IGNORED: 'Ignorado',
  PROCESSED: 'Processado',
};

export function AsaasEventsTable({
  events,
  activeFilter,
}: {
  readonly events: readonly AsaasEventRowDto[];
  readonly activeFilter: AsaasEventOutcomeFilter;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-xl border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
      <div className="flex flex-wrap items-center gap-2">
        {ASAAS_EVENT_OUTCOME_FILTERS.map((filterKey) => (
          <Link
            key={filterKey}
            href={`/painel/auditoria?aba=asaas&outcome=${filterKey}`}
            className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
              activeFilter === filterKey
                ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--accent-brand-contrast)]'
                : 'border-[var(--border-default)] bg-[var(--surface-subtle)] text-[var(--text-primary)] hover:bg-[var(--color-surface)]'
            }`}
          >
            {FILTER_LABEL[filterKey]}
          </Link>
        ))}
      </div>

      {events.length === 0 ? (
        <p className="py-6 text-center text-sm text-[var(--text-secondary)]">
          Nenhum evento de webhook Asaas encontrado para este filtro.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-default)] text-[var(--text-secondary)]">
                <th className="py-2 pr-3 font-semibold">Recebido em</th>
                <th className="py-2 pr-3 font-semibold">Evento</th>
                <th className="py-2 pr-3 font-semibold">ID Asaas</th>
                <th className="py-2 pr-3 font-semibold">Ambiente</th>
                <th className="py-2 font-semibold">Resultado</th>
              </tr>
            </thead>
            <tbody>
              {events.map((eventRow) => (
                <tr key={eventRow.id} className="border-b border-[var(--color-border-subtle)]">
                  <td className="py-2 pr-3 text-[var(--text-secondary)]">
                    {new Date(eventRow.receivedAt).toLocaleString('pt-BR')}
                  </td>
                  <td className="py-2 pr-3 font-medium text-[var(--text-primary)]">{eventRow.type}</td>
                  <td className="py-2 pr-3 font-mono text-[11px] text-[var(--text-secondary)]">{eventRow.eventId}</td>
                  <td className="py-2 pr-3 text-[var(--text-secondary)]">{eventRow.environment ?? 'GLOBAL'}</td>
                  <td className="py-2">
                    <Badge tone={OUTCOME_TONE[eventRow.outcome ?? ''] ?? 'neutral'}>
                      {eventRow.outcome ?? 'PENDENTE'}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
