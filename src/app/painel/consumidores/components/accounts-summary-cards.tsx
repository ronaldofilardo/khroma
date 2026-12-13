'use client';

import { formatMoney } from '@/lib/format';
import type { AccountDto } from '@/app/painel/consumidores/dto';

export function AccountsSummaryCards({ accounts }: { readonly accounts: readonly AccountDto[] }) {
  const totalPortfolioContracted = accounts.reduce(
    (accumulator, account) => accumulator + account.contractedTotal,
    0,
  );
  const totalPortfolioActive = accounts.reduce(
    (accumulator, account) => accumulator + account.monthlyTotal,
    0,
  );

  return (
    <div className="mb-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div className="rounded-lg border border-[var(--status-active-border)] bg-[var(--status-active-surface)] p-3 flex flex-col justify-center">
        <span className="text-xs font-medium text-[var(--status-active-text)] uppercase tracking-wider">
          Total Mensal Contratado da Carteira
        </span>
        <span className="text-xl font-bold text-[var(--status-active-text)] mt-0.5">
          {formatMoney(totalPortfolioContracted)}/mês
        </span>
        <span className="text-xs text-[var(--text-muted)] mt-0.5">
          Soma das mensalidades de todos os consumidores da carteira
        </span>
      </div>

      <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] p-3 flex flex-col justify-center">
        <span className="text-xs font-medium text-[var(--text-secondary)] uppercase tracking-wider">
          Faturamento Ativo no Ciclo
        </span>
        <span className="text-xl font-bold text-[var(--text-primary)] mt-0.5">
          {formatMoney(totalPortfolioActive)}/mês
        </span>
        <span className="text-xs text-[var(--text-muted)] mt-0.5">
          Apenas licenças atualmente ligadas (cobradas no faturamento)
        </span>
      </div>
    </div>
  );
}
