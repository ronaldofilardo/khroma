'use client';

import { useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { endProductLinkAction } from '@/app/painel/configuracoes/actions/link-actions';
import { initialFormState } from '@/lib/form-state';

export function EndLinkForm({ linkId }: { readonly linkId: string }) {
  const [state, formAction, pending] = useActionState(endProductLinkAction, initialFormState);

  return (
    <form action={formAction} className="inline-flex items-center gap-1">
      <input type="hidden" name="linkId" value={linkId} />
      <Button
        type="submit"
        size="sm"
        variant="outline"
        disabled={pending}
        className="text-xs text-[var(--status-danger-text)] hover:bg-[var(--status-danger-surface)] border-[var(--status-danger-border)]"
      >
        {pending ? 'Encerrando…' : 'Encerrar Vínculo'}
      </Button>
      {state.message && !state.ok && (
        <span className="text-xs text-[var(--status-danger-text)]">{state.message}</span>
      )}
    </form>
  );
}
