'use client';

import { useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { initialFormState } from '@/lib/form-state';
import { reportComodatoPaymentAction } from '../comodato-payment-actions';

export function ReportComodatoPaymentButton({
  installmentId,
}: {
  readonly installmentId: string;
}) {
  const [state, formAction, pending] = useActionState(
    reportComodatoPaymentAction,
    initialFormState,
  );

  return (
    <form action={formAction} className="inline-flex items-center gap-2">
      <input type="hidden" name="installmentId" value={installmentId} />
      <Button type="submit" size="sm" variant="solid" disabled={pending || state.ok}>
        {pending ? 'Informando...' : state.ok ? 'Informado' : 'Informar Pagamento'}
      </Button>
      {!state.ok && state.message !== '' && (
        <span className="text-[11px] text-[var(--status-danger-text)]">{state.message}</span>
      )}
    </form>
  );
}
