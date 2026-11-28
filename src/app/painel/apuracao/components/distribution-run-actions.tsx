'use client';

import { useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import {
  markDistributionPaidAction,
  reconcileDistributionAction,
} from '@/app/painel/apuracao/actions';
import { initialFormState } from '@/lib/form-state';
import type { DistributionRunDto } from '@/app/painel/apuracao/dto';

function RunAction({
  action,
  runId,
  label,
  pendingLabel,
}: {
  readonly action: typeof markDistributionPaidAction;
  readonly runId: string;
  readonly label: string;
  readonly pendingLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, initialFormState);

  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      <input type="hidden" name="runId" value={runId} />
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? pendingLabel : label}
      </Button>
      <FormFeedback ok={state.ok} message={state.message} />
    </form>
  );
}

export function RunActions({ run }: { readonly run: DistributionRunDto }) {
  if (run.status === 'PREVISTO') {
    return (
      <RunAction
        action={markDistributionPaidAction}
        runId={run.id}
        label="Marcar como pago"
        pendingLabel="Registrando…"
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
