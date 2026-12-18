'use client';

import type { ComplementChargeDto } from '@/app/painel/financeiro/dto';
import { STATUS_LABEL } from '@/app/painel/faturamento/status-label';

function formatMoney(amount: number): string {
  return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

export function ReportComplementList({
  complements,
}: {
  readonly complements: readonly ComplementChargeDto[];
}) {
  if (complements.length === 0) return null;

  return (
    <div className="mt-2 border-t border-[var(--color-border-subtle)] pt-2 text-xs">
      <div className="font-semibold text-[var(--color-text-secondary)]">
        Cobranças complementares (contestações confirmadas)
      </div>
      <div className="mt-1 flex flex-col gap-1">
        {complements.map((entry) => (
          <div key={entry.id} className="flex flex-wrap justify-between gap-2">
            <span>
              {formatMoney(entry.amount)} · {STATUS_LABEL[entry.status] ?? entry.status}
            </span>
            <span className="text-[var(--color-text-secondary)]">
              venc. {formatDate(entry.dueDate)}
              {entry.paidAt !== null && ` · quitada ${formatDate(entry.paidAt)}`}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
