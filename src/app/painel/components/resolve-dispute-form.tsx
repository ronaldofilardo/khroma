'use client';

import { useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { resolveClosingDisputeAction } from '@/app/painel/financeiro/closing-dispute-actions';
import { initialFormState } from '@/lib/form-state';

/** Decisão do gestor sobre uma contestação: confirmar a linha ou cancelá-la. */
export function ResolveDisputeForm({ disputeId }: { readonly disputeId: string }) {
  const [state, formAction, pending] = useActionState(resolveClosingDisputeAction, initialFormState);

  return (
    <form action={formAction} className="mt-3 flex flex-col gap-2">
      <input type="hidden" name="disputeId" value={disputeId} />
      <textarea
        name="note"
        maxLength={500}
        rows={2}
        placeholder="Observação (opcional)"
        className="w-full rounded border px-2 py-1 text-xs"
      />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" name="decision" value="CONFIRMADA" size="sm" disabled={pending}>
          Confirmar linha na cobrança
        </Button>
        <Button
          type="submit"
          name="decision"
          value="CANCELADA"
          size="sm"
          variant="outline"
          disabled={pending}
        >
          Cancelar linha
        </Button>
      </div>
      <FormFeedback ok={state.ok} message={state.message} />
    </form>
  );
}
