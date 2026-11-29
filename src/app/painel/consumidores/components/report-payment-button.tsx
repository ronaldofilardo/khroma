'use client';

import { useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { initialFormState } from '@/lib/form-state';
import { reportActivationPaymentAction } from '@/app/painel/financeiro/actions';

/**
 * Etapa 3 do fluxo manual da 1ª licença: o integrador informa ao SUPORTE que
 * pagou o boleto. Enquanto o gateway Asaas não automatizar a quitação, este
 * relato é manual — depois disso o botão deixa de ser necessário.
 */
export function ReportPaymentButton({ chargeId }: { readonly chargeId: string }) {
  const [state, formAction, pending] = useActionState(
    reportActivationPaymentAction,
    initialFormState,
  );

  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      <input type="hidden" name="chargeId" value={chargeId} />
      <Button type="submit" size="sm" variant="solid" disabled={pending}>
        {pending ? 'Informando…' : 'Informar Pagamento do Boleto'}
      </Button>
      <FormFeedback ok={state.ok} message={state.message} />
    </form>
  );
}
