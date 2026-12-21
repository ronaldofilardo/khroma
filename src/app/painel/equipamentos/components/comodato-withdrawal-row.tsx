'use client';

import { useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { initialFormState } from '@/lib/form-state';
import type { ComodatoWithdrawalRowDto } from '@/modules/billing/server/comodato-withdrawal-read-service';
import {
  applyWithdrawalPenaltyAction,
  resolveWithdrawalReinstallAction,
  resolveWithdrawalReturnAction,
} from '../comodato-withdrawal-actions';

const STATUS_LABELS: Record<string, string> = {
  AGUARDANDO_DESTINO: 'Aguardando destino',
  DEVOLVIDO: 'Devolvido',
  REINSTALADO: 'Reinstalado',
  MULTA_APLICADA: 'Multa aplicada',
};

function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function SimpleWithdrawalAction({
  withdrawalId,
  label,
  action,
}: {
  readonly withdrawalId: string;
  readonly label: string;
  readonly action: typeof resolveWithdrawalReturnAction;
}) {
  const [state, formAction, pending] = useActionState(action, initialFormState);
  return (
    <form action={formAction} className="inline-flex items-center gap-1">
      <input type="hidden" name="withdrawalId" value={withdrawalId} />
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {pending ? 'Salvando…' : label}
      </Button>
      <FormFeedback ok={state.ok} message={state.message} />
    </form>
  );
}

export function ComodatoWithdrawalRow({
  row,
  canReinstall,
  canApplyPenalty,
}: {
  readonly row: ComodatoWithdrawalRowDto;
  readonly canReinstall: boolean;
  readonly canApplyPenalty: boolean;
}) {
  const [reinstallState, reinstallAction, reinstalling] = useActionState(
    resolveWithdrawalReinstallAction,
    initialFormState,
  );
  const canReturn = row.status === 'AGUARDANDO_DESTINO' || row.status === 'MULTA_APLICADA';
  const showReinstall = canReinstall && row.status === 'AGUARDANDO_DESTINO' && !row.isOverdue;
  const showPenalty = canApplyPenalty && row.status === 'AGUARDANDO_DESTINO' && row.isOverdue;
  const deadline = new Date(row.returnDeadlineAt).toLocaleDateString('pt-BR');

  return (
    <li className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-[var(--border-default)] p-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span>
          <strong>{row.serialNumber}</strong> · {row.productName} · {STATUS_LABELS[row.status] ?? row.status} · Prazo: {deadline}
          {row.isOverdue ? <strong className="ml-1 text-[var(--status-danger-text)]">(Vencido)</strong> : null}
          {row.penaltyAmount !== null ? ` · Multa: ${formatCurrency(row.penaltyAmount)}` : null}
        </span>
        <span className="flex flex-wrap gap-2">
          {canReturn ? <SimpleWithdrawalAction withdrawalId={row.id} label="Registrar devolução" action={resolveWithdrawalReturnAction} /> : null}
          {showPenalty ? <SimpleWithdrawalAction withdrawalId={row.id} label="Aplicar multa 20%" action={applyWithdrawalPenaltyAction} /> : null}
        </span>
      </div>
      {showReinstall ? (
        <form action={reinstallAction} className="grid gap-2 md:grid-cols-3">
          <input type="hidden" name="withdrawalId" value={row.id} />
          <input name="consumerAccountId" required placeholder="UUID da conta consumidora" className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-page)] px-2 py-1 text-xs" />
          <input name="contractItemId" required placeholder="UUID do item de contrato" className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-page)] px-2 py-1 text-xs" />
          <Button type="submit" size="sm" disabled={reinstalling}>{reinstalling ? 'Reinstalando…' : 'Reinstalar'}</Button>
          <div className="md:col-span-3"><FormFeedback ok={reinstallState.ok} message={reinstallState.message} /></div>
        </form>
      ) : null}
    </li>
  );
}
