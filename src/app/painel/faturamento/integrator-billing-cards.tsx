import Link from 'next/link';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { formatMoney } from '@/app/painel/faturamento/amount-format';
import { STATUS_LABEL } from '@/app/painel/faturamento/status-label';
import type { IntegratorBillingCardDto } from '@/modules/billing/server/faturamento-integrator-cards-service';

const OP_LABEL: Readonly<Record<string, string>> = {
  ACTIVE: 'Ativo',
  SUSPENDED: 'Suspenso',
  DEPARTED: 'Afastado',
  CUSTODY_ACTIVE: 'Custódia (Ativo)',
  CUSTODY_DEPARTED: 'Custódia (Afastado)',
};

export function IntegratorBillingCards({
  cards,
  period,
}: {
  readonly cards: readonly IntegratorBillingCardDto[];
  readonly period: string;
}) {
  return (
    <section className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] p-[var(--space-5)]">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <Heading as="h2" variant="h3">Integradores da Rede ({cards.length})</Heading>
          <Text tone="secondary" className="text-xs">
            Clique em um integrador para abrir todo o histórico de ações na plataforma.
          </Text>
        </div>
      </div>

      {cards.length === 0 ? (
        <Text tone="muted">Nenhum integrador encontrado para os filtros informados.</Text>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => (
            <Link
              key={card.id}
              href={`/painel/faturamento/integradores/${card.id}`}
              className="flex flex-col justify-between rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface-subtle)] p-4 text-xs transition hover:border-[var(--color-primary)]"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-semibold text-[var(--text-primary)]">{card.name}</span>
                  <span className="rounded bg-[var(--surface-inset)] px-1.5 py-0.5 text-[11px] font-medium">
                    {OP_LABEL[card.operationalStatus] ?? card.operationalStatus}
                  </span>
                </div>
                <div className="mt-1 text-[var(--text-secondary)]">
                  Gestor: <strong>{card.managerName ?? 'Custódia Direta SUPORTE'}</strong>
                </div>
                {card.isBlocked && (
                  <div className="mt-1.5 inline-block rounded bg-[var(--status-danger-surface)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--status-danger-text)]">
                    Bloqueado por inadimplência
                  </div>
                )}
              </div>

              <div className="mt-3 space-y-2 border-t border-[var(--color-border-subtle)] pt-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Fechamento ({period})</span>
                  <span className="font-semibold">
                    {card.settlementDay !== null ? `Acerto Dia ${card.settlementDay}` : 'Sem dia de acerto'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[var(--text-secondary)]">
                  <span>
                    {card.closing
                      ? `v${card.closing.version} · ${STATUS_LABEL[card.closing.status] ?? card.closing.status}`
                      : 'Sem fechamento gerado'}
                  </span>
                  {card.closing && <span className="font-semibold">{formatMoney(card.closing.netAmount)}</span>}
                </div>
                {card.closing && card.closing.openDisputesCount > 0 && (
                  <div className="text-[11px] font-semibold text-[var(--status-warning-text)]">
                    {card.closing.openDisputesCount} contestação(ões) aberta(s)
                  </div>
                )}
                <div className="flex items-center justify-between border-t border-dashed border-[var(--color-border-subtle)] pt-2 text-[11px]">
                  <span className="text-[var(--text-muted)]">1ªs Licenças (Sob demanda)</span>
                  <span className="font-medium">
                    {card.awaitingBoletoCount} p/ boleto · {card.awaitingConfirmationCount} p/ ativar
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
