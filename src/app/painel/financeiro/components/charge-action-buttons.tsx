'use client';

import { useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { cancelChargeAction, markOwnChargePaidAction } from '@/app/painel/financeiro/actions';
import { initialFormState } from '@/lib/form-state';

export function CancelButton({ chargeId }: { readonly chargeId: string }) {
  const [state, formAction, pending] = useActionState(cancelChargeAction, initialFormState);

  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      <input type="hidden" name="chargeId" value={chargeId} />
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {pending ? 'Cancelando…' : 'Cancelar'}
      </Button>
      <FormFeedback ok={state.ok} message={state.message} />
    </form>
  );
}

export function MarkPaidButton({ chargeId }: { readonly chargeId: string }) {
  const [state, formAction, pending] = useActionState(markOwnChargePaidAction, initialFormState);

  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      <input type="hidden" name="chargeId" value={chargeId} />
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? 'Registrando…' : 'Registrar pagamento'}
      </Button>
      <FormFeedback ok={state.ok} message={state.message} />
    </form>
  );
}
