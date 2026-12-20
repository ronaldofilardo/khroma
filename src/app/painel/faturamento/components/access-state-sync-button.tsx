'use client';

import { useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { initialFormState } from '@/lib/form-state';
import { syncAccessStateManualAction } from '@/app/painel/faturamento/access-state-sync-actions';

export function AccessStateSyncButton() {
  const [state, action, pending] = useActionState(syncAccessStateManualAction, initialFormState);

  return (
    <div className="flex flex-col items-end gap-1">
      <form action={action}>
        <Button type="submit" size="sm" variant="outline" disabled={pending}>
          {pending ? 'Verificando…' : 'Verificar vencimentos e bloqueios'}
        </Button>
      </form>
      <FormFeedback ok={state.ok} message={state.message} />
    </div>
  );
}
