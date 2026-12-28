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
            Painel Financeiro 360 da Carteira Regional
          </Heading>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Faturamento consolidado dos integradores, inadimplência de consumidores e comissão master do gestor.
          </p>
        </div>
        {summary.overdueChargesTotalCount > 0 && (
          <span className="rounded-full bg-[var(--status-danger-surface)] px-3 py-1 text-xs font-bold text-[var(--status-danger-text)]">
            {summary.overdueChargesTotalCount} fatura(s) em atraso na região
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4">
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3">
          <div className="text-xs font-semibold text-[var(--color-text-secondary)]">Total Faturado na Região</div>
          <div className="text-lg font-bold text-[var(--color-text-primary)] mt-1">
            {formatMoney(summary.totalPortfolioBilled)}
          </div>
          <div className="text-xs text-[var(--color-text-secondary)]">Cobranças emitidas</div>
        </div>

        <div className="rounded-lg border border-[var(--status-active-border)] bg-[var(--status-active-surface)] p-3">
          <div className="text-xs font-semibold text-[var(--status-active-text)]">Total Recebido</div>
          <div className="text-lg font-bold text-[var(--status-active-text)] mt-1">
            {formatMoney(summary.totalPortfolioReceived)}
          </div>
          <div className="text-xs text-[var(--status-active-text)]">Consumidores adimplentes</div>
        </div>

        <div className="rounded-lg border border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] p-3">
          <div className="text-xs font-semibold text-[var(--status-danger-text)]">Inadimplência Regional</div>
          <div className="text-lg font-bold text-[var(--status-danger-text)] mt-1">
            {formatMoney(summary.totalPortfolioOverdue)}
          </div>
          <div className="text-xs text-[var(--status-danger-text)]">{summary.overdueChargesTotalCount} faturas vencidas</div>
        </div>

        <div className="rounded-lg border border-[var(--status-info-border)] bg-[var(--status-info-surface)] p-3">
          <div className="text-xs font-semibold text-[var(--status-info-text)]">
            Comissão Master ({summary.gestorCommissionPercent}%)
          </div>
          <div className="text-lg font-bold text-[var(--status-info-text)] mt-1">
            {formatMoney(summary.gestorEstimatedCommission)}
          </div>
          <div className="text-xs text-[var(--status-info-text)]">Estimada s/ recebimento</div>
        </div>
      </div>
    </div>
  );
}
