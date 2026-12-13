'use client';

import { useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { initialFormState } from '@/lib/form-state';
import { acceptLegalDocumentsAction } from '@/app/painel/actions/acceptance-actions';

/** Confirmação de aceite com erro visível na própria tela de bloqueio. */
export function AcceptanceForm({ versionIds }: { readonly versionIds: readonly string[] }) {
  const [state, formAction, pending] = useActionState(acceptLegalDocumentsAction, initialFormState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {versionIds.map((id) => (
        <input key={id} type="hidden" name="versionIds" value={id} />
      ))}
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" required className="mt-1" />
        <span>Li e aceito os documentos acima.</span>
      </label>
      <FormFeedback ok={state.ok} message={state.message} />
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? 'Registrando…' : 'Aceitar e continuar'}
      </Button>
    </form>
  );
}
