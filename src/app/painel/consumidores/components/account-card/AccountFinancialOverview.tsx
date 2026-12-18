'use client';

import type { AccountDto } from '@/app/painel/consumidores/dto';
import { formatMoney } from '@/app/painel/consumidores/utils/formatters';

type AccountFinancialOverviewProps = {
  readonly account: AccountDto;
  readonly canManage: boolean;
};

/** Panorama compacto de custos Khroma, faturamento ativo e margem em 60/30/10. */
export function AccountFinancialOverview({ account, canManage }: AccountFinancialOverviewProps) {
  const overview = account.marginOverview;
  const showMargin = canManage && Boolean(overview?.hasActiveMargin);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs">
        <span className="text-[var(--text-secondary)]">Custo Khroma mensal:</span>
        <strong className="font-semibold tabular-nums text-[var(--text-primary)]">
          {formatMoney(account.contractedTotal)}/mês
        </strong>
      </div>

      <div className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs text-[var(--text-secondary)]">
        <span>Faturamento ativo (ligadas):</span>
        <strong
          className={
            account.monthlyTotal > 0
              ? 'font-semibold tabular-nums text-[var(--status-active-text)]'
              : 'tabular-nums text-[var(--text-primary)]'
          }
        >
          {formatMoney(account.monthlyTotal)}/mês
        </strong>
      </div>

      {showMargin && overview && (
        <>
          <div className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs">
            <span className="text-[var(--text-secondary)]">Margem Integrador:</span>
            <strong className="font-semibold tabular-nums text-[var(--status-active-text)]">
              + {formatMoney(overview.totalMarginAmount)}/mês
            </strong>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs">
            <span className="text-[var(--text-secondary)]">Valor Final Cliente:</span>
            <strong className="text-sm font-bold tabular-nums text-[var(--accent-trust)]">
              {formatMoney(overview.clientMonthlyTotal)}/mês
            </strong>
          </div>
        </>
      )}
    </div>
  );
}
