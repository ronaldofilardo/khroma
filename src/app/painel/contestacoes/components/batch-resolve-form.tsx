'use client';

import { useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { resolveClosingDisputesBatchAction } from '@/app/painel/contestacoes/actions';
import { initialFormState } from '@/lib/form-state';

/** Resolução em lote de todas as contestações abertas de um integrador. */
export function BatchResolveForm({ disputeIds }: { readonly disputeIds: readonly string[] }) {
  const [state, formAction, pending] = useActionState(
    resolveClosingDisputesBatchAction,
    initialFormState,
  );

  return (
    <form
      action={formAction}
      className="mt-3 flex flex-col gap-2 rounded border border-[var(--border-default)] bg-[var(--surface-card)] p-3 text-xs"
    >
      {disputeIds.map((id) => (
        <input key={id} type="hidden" name="disputeIds" value={id} />
      ))}
      <div className="font-semibold text-[var(--text-primary)]">
        Resolver todas ({disputeIds.length}) deste integrador em lote
      </div>
      <textarea
        name="note"
        required
        minLength={5}
        maxLength={500}
        rows={2}
        placeholder="Justificativa obrigatória para resolução em lote (mínimo 5 caracteres)"
        className="w-full rounded border px-2 py-1 text-xs"
      />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" name="decision" value="CONFIRMADA" size="sm" disabled={pending}>
          Confirmar todas na cobrança
        </Button>
        <Button type="submit" name="decision" value="CANCELADA" size="sm" variant="outline" disabled={pending}>
          Cancelar todas
        </Button>
      </div>
      <FormFeedback ok={state.ok} message={state.message} />
    </form>
  );
}
