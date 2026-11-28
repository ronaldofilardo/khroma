'use client';

import type { IntegratorFinancialCardDto } from '@/modules/billing/server/gestor-financial-360-read';

function formatMoney(amount: number): string {
  return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

type RankingProps = {
  readonly integrators: readonly IntegratorFinancialCardDto[];
};

export function IntegratorFinancialRankingCard({ integrators }: RankingProps) {
  if (integrators.length === 0) {
    return null;
  }

  return (
    <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-5 shadow-sm">
      <div className="mb-4">
        <h3 className="text-sm font-bold text-[var(--color-text-primary)]">
          Desempenho Financeiro por Integrador
        </h3>
        <p className="text-xs text-[var(--color-text-secondary)]">
          Acompanhamento individual de arrecadação e nível de atraso por parceiro regional.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
            <tr>
              <th className="py-2.5 font-semibold">Integrador</th>
              <th className="py-2.5 font-semibold text-right">Faturado</th>
              <th className="py-2.5 font-semibold text-right">Recebido</th>
              <th className="py-2.5 font-semibold text-right">Vencido</th>
              <th className="py-2.5 font-semibold text-center">Faturas Vencidas</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border-subtle)]">
            {integrators.map((integ) => (
              <tr key={integ.integratorId} className="hover:bg-[var(--color-surface-subtle)]">
                <td className="py-2.5 font-medium text-[var(--color-text-primary)]">
                  {integ.integratorName}
                </td>
                <td className="py-2.5 text-right text-[var(--color-text-secondary)]">
                  {formatMoney(integ.totalBilled)}
                </td>
                <td className="py-2.5 text-right font-medium text-emerald-700">
                  {formatMoney(integ.totalReceived)}
                </td>
                <td className="py-2.5 text-right font-medium text-red-600">
                  {formatMoney(integ.totalOverdue)}
                </td>
                <td className="py-2.5 text-center">
                  {integ.overdueChargesCount > 0 ? (
                    <span className="rounded bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-800">
                      {integ.overdueChargesCount} atrasada(s)
                    </span>
                  ) : (
                    <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                      100% em dia
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
