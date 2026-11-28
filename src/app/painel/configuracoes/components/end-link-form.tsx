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
        className="text-xs text-rose-700 hover:bg-rose-50 border-rose-200"
      >
        {pending ? 'Encerrando…' : 'Encerrar Vínculo'}
      </Button>
      {state.message && !state.ok && (
        <span className="text-xs text-rose-600">{state.message}</span>
      )}
    </form>
  );
}
