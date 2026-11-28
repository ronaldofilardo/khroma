'use client';

import type { GestorPortfolioFinancialSummaryDto } from '@/modules/billing/server/gestor-financial-360-read';

function formatMoney(amount: number): string {
  return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

type CardProps = {
  readonly summary: GestorPortfolioFinancialSummaryDto;
};

export function PortfolioFinancialSummaryCard({ summary }: CardProps) {
  return (
    <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-5 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[var(--color-border-subtle)] gap-2">
        <div>
          <h2 className="text-base font-bold text-[var(--color-text-primary)]">
            Painel Financeiro 360 da Carteira Regional
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Faturamento consolidado dos integradores, inadimplência de consumidores e comissão master do gestor.
          </p>
        </div>
        {summary.overdueChargesTotalCount > 0 && (
          <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-700">
            {summary.overdueChargesTotalCount} fatura(s) em atraso na região
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4">
        <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
          <div className="text-[11px] font-semibold text-slate-600">Total Faturado na Região</div>
          <div className="text-lg font-bold text-slate-900 mt-1">
            {formatMoney(summary.totalPortfolioBilled)}
          </div>
          <div className="text-[10px] text-slate-500">Cobranças emitidas</div>
        </div>

        <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3">
          <div className="text-[11px] font-semibold text-emerald-800">Total Recebido</div>
          <div className="text-lg font-bold text-emerald-950 mt-1">
            {formatMoney(summary.totalPortfolioReceived)}
          </div>
          <div className="text-[10px] text-emerald-700">Consumidores adimplentes</div>
        </div>

        <div className="rounded-lg border border-red-200 bg-red-50/60 p-3">
          <div className="text-[11px] font-semibold text-red-800">Inadimplência Regional</div>
          <div className="text-lg font-bold text-red-950 mt-1">
            {formatMoney(summary.totalPortfolioOverdue)}
          </div>
          <div className="text-[10px] text-red-700">{summary.overdueChargesTotalCount} faturas vencidas</div>
        </div>

        <div className="rounded-lg border border-blue-200 bg-blue-50/60 p-3">
          <div className="text-[11px] font-semibold text-blue-800">
            Comissão Master ({summary.gestorCommissionPercent}%)
          </div>
          <div className="text-lg font-bold text-blue-950 mt-1">
            {formatMoney(summary.gestorEstimatedCommission)}
          </div>
          <div className="text-[10px] text-blue-700">Estimada s/ recebimento</div>
        </div>
      </div>
    </div>
  );
}
