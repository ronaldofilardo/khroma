'use client';

import type { IntegratorFinancialCardDto } from '@/modules/billing/server/gestor-financial-360-read';
import { Heading } from '@/design-system/typography/heading';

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
    <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-5">
      <div className="mb-4">
        <Heading as="h3" variant="card" className="font-bold">
          Desempenho Financeiro por Integrador
        </Heading>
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
                <td className="py-2.5 text-right font-medium text-[var(--status-active-text)]">
                  {formatMoney(integ.totalReceived)}
                </td>
                <td className="py-2.5 text-right font-medium text-[var(--status-danger-text)]">
                  {formatMoney(integ.totalOverdue)}
                </td>
                <td className="py-2.5 text-center">
                  {integ.overdueChargesCount > 0 ? (
                    <span className="rounded bg-[var(--status-danger-surface)] px-2 py-0.5 text-xs font-bold text-[var(--status-danger-text)]">
                      {integ.overdueChargesCount} atrasada(s)
                    </span>
                  ) : (
                    <span className="rounded bg-[var(--status-active-surface)] px-2 py-0.5 text-xs font-semibold text-[var(--status-active-text)]">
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
