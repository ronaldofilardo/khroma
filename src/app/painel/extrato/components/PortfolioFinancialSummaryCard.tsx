'use client';

import type { GestorPortfolioFinancialSummaryDto } from '@/modules/billing/server/gestor-financial-360-read';
import { Heading } from '@/design-system/typography/heading';

function formatMoney(amount: number): string {
  return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

type CardProps = {
  readonly summary: GestorPortfolioFinancialSummaryDto;
};

export function PortfolioFinancialSummaryCard({ summary }: CardProps) {
  return (
    <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[var(--color-border-subtle)] gap-2">
        <div>
          <Heading as="h2" variant="section" className="font-bold">
            Resumo B2B da Carteira Regional
          </Heading>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Fechamentos B2B e parcelas de comodato dos seus integradores (sem valores cobrados de consumidores finais).
          </p>
        </div>
        {summary.overdueClosingsTotalCount > 0 && (
          <span className="rounded-full bg-[var(--status-danger-surface)] px-3 py-1 text-xs font-bold text-[var(--status-danger-text)]">
            {summary.overdueClosingsTotalCount} fechamento(s) em atraso
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4">
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3">
          <div className="text-xs font-semibold text-[var(--color-text-secondary)]">Fechamentos B2B Emitidos</div>
          <div className="text-lg font-bold text-[var(--color-text-primary)] mt-1">
            {formatMoney(summary.totalB2bBilled)}
          </div>
          <div className="text-xs text-[var(--color-text-secondary)]">Total em vigor</div>
        </div>

        <div className="rounded-lg border border-[var(--status-active-border)] bg-[var(--status-active-surface)] p-3">
          <div className="text-xs font-semibold text-[var(--status-active-text)]">Quitados</div>
          <div className="text-lg font-bold text-[var(--status-active-text)] mt-1">
            {formatMoney(summary.totalB2bPaid)}
          </div>
          <div className="text-xs text-[var(--status-active-text)]">Fechamentos pagos</div>
        </div>

        <div className="rounded-lg border border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] p-3">
          <div className="text-xs font-semibold text-[var(--status-danger-text)]">Em Atraso</div>
          <div className="text-lg font-bold text-[var(--status-danger-text)] mt-1">
            {formatMoney(summary.totalB2bOverdue)}
          </div>
          <div className="text-xs text-[var(--status-danger-text)]">
            {summary.overdueClosingsTotalCount} fechamento(s) atrasado(s)
          </div>
        </div>

        <div className="rounded-lg border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] p-3">
          <div className="text-xs font-semibold text-[var(--status-pending-text)]">Comodatos Vencidos</div>
          <div className="text-lg font-bold text-[var(--status-pending-text)] mt-1 tabular-nums">
            {summary.overdueComodatoTotalCount}
          </div>
          <div className="text-xs text-[var(--status-pending-text)]">Parcela(s) em atraso</div>
        </div>
      </div>
    </div>
  );
}
