'use client';

import { useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { initialFormState } from '@/lib/form-state';
import type { ComodatoWithdrawalsPayload } from '@/modules/billing/server/comodato-withdrawal-read-service';
import { startComodatoWithdrawalAction } from '../comodato-withdrawal-actions';
import { ComodatoWithdrawalRow } from './comodato-withdrawal-row';
import { Heading } from '@/design-system/typography/heading';

export function ComodatoWithdrawalsSection({
  payload,
  canStart,
  canReinstall,
  canApplyPenalty,
}: {
  readonly payload: ComodatoWithdrawalsPayload;
  readonly canStart: boolean;
  readonly canReinstall: boolean;
  readonly canApplyPenalty: boolean;
}) {
  const [startState, startAction, starting] = useActionState(
    startComodatoWithdrawalAction,
    initialFormState,
  );
  const showStartForm = canStart && payload.withdrawableInventories.length > 0;

  return (
    <section className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
      <div>
        <Heading as="h2" variant="section">
          Retiradas de comodato (janela de 30 dias)
        </Heading>
        <p className="text-xs text-[var(--text-secondary)]">
          Acompanhe devoluções, reinstalações e aplicação de multa rescisória de 20% após o prazo.
        </p>
      </div>

      {showStartForm ? (
        <form action={startAction} className="grid gap-2 rounded-[var(--radius-md)] border border-[var(--border-default)] p-3 md:grid-cols-3">
          <select name="inventoryId" required className="rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-card)] px-2 py-1.5 text-xs">
            {payload.withdrawableInventories.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.serialNumber} — {entry.productName}
              </option>
            ))}
          </select>
          <input name="reason" maxLength={300} placeholder="Motivo (opcional)" className="rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-card)] px-2 py-1.5 text-xs" />
          <Button type="submit" size="sm" disabled={starting}>
            {starting ? 'Iniciando…' : 'Iniciar retirada'}
          </Button>
          <div className="md:col-span-3"><FormFeedback ok={startState.ok} message={startState.message} /></div>
        </form>
      ) : null}

      {payload.withdrawals.length === 0 ? (
        <p className="text-xs text-[var(--text-muted)]">Nenhuma retirada de comodato registrada.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {payload.withdrawals.map((row) => (
            <ComodatoWithdrawalRow
              key={row.id}
              row={row}
              canReinstall={canReinstall}
              canApplyPenalty={canApplyPenalty}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
