'use client';

import { useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { settleComplementChargeAction } from '@/app/painel/faturamento/closing-settlement-actions';
import { initialFormState } from '@/lib/form-state';
import { formatMoney } from '@/app/painel/faturamento/amount-format';

export function ComplementSettleButton({
  complementId,
  amount,
}: {
  readonly complementId: string;
  readonly amount: number;
}) {
  const [state, formAction, pending] = useActionState(
    settleComplementChargeAction,
    initialFormState,
  );
  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      <input type="hidden" name="complementId" value={complementId} />
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {pending ? 'Quitando…' : `Quitar compl. (${formatMoney(amount)})`}
      </Button>
      <FormFeedback ok={state.ok} message={state.message} />
    </form>
  );
}
