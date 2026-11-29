'use client';

import type { FC } from 'react';
import { Heading } from '@/design-system/typography/heading';
import type { AccountCardHeaderProps } from '@/app/painel/consumidores/types/account-card-props';
import { formatMoney } from '@/app/painel/consumidores/utils/formatters';
import { DueDaySelector } from './DueDaySelector';

export const AccountCardHeader: FC<AccountCardHeaderProps> = ({
  account,
  canManage,
}) => {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <Heading as="h3" variant="h3" className="text-base font-semibold">
            {account.name}
          </Heading>
          <span className="rounded bg-blue-500/15 border border-blue-500/30 px-1.5 py-0.5 text-xs font-medium text-blue-400">
            {account.kindLabel}
          </span>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 text-xs">
            <span className="text-emerald-300 font-medium">Valor mensal a ser pago:</span>
            <strong className="text-sm font-bold text-emerald-400">
              {formatMoney(account.contractedTotal)}/mês
            </strong>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-md bg-[var(--surface-subtle)] border border-[var(--border-default)] px-2.5 py-1 text-xs text-[var(--text-secondary)]">
            <span>Faturamento ativo (licenças ligadas):</span>
            <strong className={account.monthlyTotal > 0 ? "text-emerald-400 font-semibold" : "text-[var(--text-primary)]"}>
              {formatMoney(account.monthlyTotal)}/mês
            </strong>
          </div>

          {account.enabledWithoutPrice > 0 && (
            <span className="rounded bg-amber-500/15 border border-amber-500/30 px-2 py-1 text-xs font-medium text-amber-400">
              {account.enabledWithoutPrice} item(ns) ligado(s) sem preço vigente
            </span>
          )}
        </div>
      </div>
      {canManage && <DueDaySelector account={account} />}
    </div>
  );
};