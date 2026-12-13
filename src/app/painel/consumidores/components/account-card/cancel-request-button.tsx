'use client';

import { useActionState } from 'react';
import { cancelRequestAction } from '@/app/painel/consumidores/equipment-asset-actions';
import { initialFormState } from '@/lib/form-state';

/** Botão de cancelamento do pedido de remessa em aberto do ativo. */
export function CancelRequestButton({ requestId }: { readonly requestId: string }) {
  const [state, formAction, pending] = useActionState(cancelRequestAction, initialFormState);

  return (
    <form action={formAction}>
      <input type="hidden" name="requestId" value={requestId} />
      <button
        type="submit"
        disabled={pending}
        className="rounded border border-[var(--status-danger-border)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--status-danger-text)] hover:bg-[var(--status-danger-surface)] disabled:opacity-50"
      >
        {pending ? 'Cancelando…' : 'Cancelar pedido'}
      </button>
      {!state.ok && state.message ? (
        <span className="ml-1 text-[10px] text-[var(--status-danger-text)]">{state.message}</span>
      ) : null}
    </form>
  );
}
