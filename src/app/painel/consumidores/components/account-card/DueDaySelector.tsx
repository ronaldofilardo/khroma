'use client';

import type { FC } from 'react';
import type { AccountDto } from '@/app/painel/consumidores/dto';

interface DueDaySelectorProps {
  readonly account: AccountDto;
}

/** Exibe o dia de vencimento e estado de trava comercial no cabeçalho da conta. */
export const DueDaySelector: FC<DueDaySelectorProps> = ({ account }) => {
  const isLocked = Boolean(account.commercialTerms?.isLocked);
  return (
    <div className="flex flex-col items-end gap-0.5 rounded-md border border-[var(--border-default)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs">
      <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
        Vencimento {isLocked ? '· Travado' : '· Editável'}
      </span>
      <strong className="font-semibold text-[var(--text-primary)]">
        Dia {account.dueDay}
      </strong>
    </div>
  );
};
