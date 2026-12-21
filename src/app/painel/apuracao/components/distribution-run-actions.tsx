'use client';

import { useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import {
  markDistributionPaidAction,
  reconcileDistributionAction,
} from '@/app/painel/apuracao/actions';
import {
  getLinePaymentBlockReason,
  type LineStatus,
} from '@/modules/distribution/domain/distribution-line-invoice-rules';
import type { DistributionActor } from '@/modules/distribution/domain/distribution-types';
import { initialFormState } from '@/lib/form-state';
import type { DistributionRunDto } from '@/app/painel/apuracao/dto';

function RunAction({
  action,
  runId,
  label,
  pendingLabel,
  disabledReason,
}: {
  readonly action: typeof markDistributionPaidAction;
  readonly runId: string;
  readonly label: string;
  readonly pendingLabel: string;
  readonly disabledReason?: string | null;
}) {
  const [state, formAction, pending] = useActionState(action, initialFormState);

  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      <input type="hidden" name="runId" value={runId} />
      <Button type="submit" size="sm" disabled={pending || Boolean(disabledReason)}>
        {pending ? pendingLabel : label}
      </Button>
      {disabledReason ? (
        <span className="text-xs text-[var(--text-muted)]">{disabledReason}</span>
      ) : null}
      <FormFeedback ok={state.ok} message={state.message} />
    </form>
  );
}

export function RunActions({ run }: { readonly run: DistributionRunDto }) {
  if (run.status === 'PREVISTO') {
    const hasPendingInvoice = run.lines.some(
      (line) =>
        line.status === 'PREVISTO' &&
        getLinePaymentBlockReason({
          actor: line.actor as DistributionActor,
          status: line.status as LineStatus,
          invoiceStatus: line.invoiceStatus,
        }) !== null,
    );
    return (
      <RunAction
        action={markDistributionPaidAction}
        runId={run.id}
        label="Marcar como pago"
        pendingLabel="Registrando…"
        disabledReason={hasPendingInvoice ? 'Valide as NFs pendentes antes de pagar' : null}
      />
    );
  }
  if (run.status === 'PAGO') {
    return (
      <RunAction
        action={reconcileDistributionAction}
        runId={run.id}
        label="Conciliar"
        pendingLabel="Conciliando…"
      />
    );
  }
  return null;
}
