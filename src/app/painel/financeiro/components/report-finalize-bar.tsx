'use client';

import { useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { finalizeIntegratorClosingAction } from '@/app/painel/financeiro/closing-finalize-actions';
import { initialFormState } from '@/lib/form-state';
import type { ReportDto } from '@/app/painel/financeiro/dto';

function formatMoney(amount: number): string {
  return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/** Barra de encerramento antecipado do fechamento pelo integrador (Requisito 1). */
export function ReportFinalizeBar({ report }: { readonly report: ReportDto }) {
  const [state, formAction, pending] = useActionState(
    finalizeIntegratorClosingAction,
    initialFormState,
  );
  const openDisputes = report.lines.filter((line) => line.dispute?.status === 'ABERTA');
  const contestedAmount = openDisputes.reduce((sum, line) => sum + line.amount, 0);
  const netAmount = Math.max(Math.round((report.total - contestedAmount) * 100) / 100, 0);

  const ctaLabel =
    openDisputes.length === 0
      ? 'Aceitar sem contestações e gerar boleto'
      : netAmount > 0
        ? 'Contestar e gerar boleto dos demais'
        : 'Encerrar e enviar contestações para análise';

  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--border-default)] bg-[var(--surface-card)] px-3 py-2 text-xs">
      <div className="flex flex-wrap items-center gap-2 text-[var(--text-secondary)]">
        <span>
          Contestações abertas: <strong className="text-[var(--text-primary)]">{openDisputes.length}</strong>
        </span>
        {openDisputes.length > 0 && (
          <span>
            · Retido: <strong className="text-[var(--text-primary)]">{formatMoney(contestedAmount)}</strong>
          </span>
        )}
        <span>
          · Valor do boleto: <strong className="text-[var(--text-primary)]">{formatMoney(netAmount)}</strong>
        </span>
      </div>
      <form action={formAction} className="flex flex-col items-end gap-1">
        <input type="hidden" name="reportId" value={report.id} />
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? 'Processando…' : ctaLabel}
        </Button>
        <FormFeedback ok={state.ok} message={state.message} />
      </form>
    </div>
  );
}
