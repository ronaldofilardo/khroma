'use client';

import { useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { resolveClosingDisputeAction } from '@/app/painel/financeiro/closing-dispute-actions';
import { initialFormState } from '@/lib/form-state';

/** Decisão sobre uma contestação: confirmar a linha ou cancelá-la. */
export function ResolveDisputeForm({
  disputeId,
  requireNote = false,
}: {
  readonly disputeId: string;
  readonly requireNote?: boolean;
}) {
  const [state, formAction, pending] = useActionState(resolveClosingDisputeAction, initialFormState);

  return (
    <form action={formAction} className="mt-3 flex flex-col gap-2">
      <input type="hidden" name="disputeId" value={disputeId} />
      <textarea
        name="note"
        required={requireNote}
        minLength={requireNote ? 5 : undefined}
        maxLength={500}
        rows={2}
        placeholder={
          requireNote
            ? 'Justificativa obrigatória para intervenção do SUPORTE'
            : 'Observação (obrigatória ao cancelar, mín. 5 caracteres)'
        }
        className="w-full rounded border px-2 py-1 text-xs"
      />
      <div className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-2 py-1 text-[11px] text-[var(--text-secondary)]">
        Atenção: deferir a contestação de uma linha de licença não remove nem estorna taxas operacionais Asaas associadas.
      </div>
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
