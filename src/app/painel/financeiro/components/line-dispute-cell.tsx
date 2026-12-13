'use client';

import { useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { openClosingDisputeAction } from '@/app/painel/financeiro/closing-dispute-actions';
import { initialFormState } from '@/lib/form-state';
import type { ReportLineDto } from '@/app/painel/financeiro/dto';

const DISPUTE_LABEL: Readonly<Record<string, string>> = {
  ABERTA: 'Em contestação',
  CONFIRMADA: 'Gestor confirmou a linha',
  CANCELADA: 'Gestor cancelou a linha',
};

function OpenDisputeForm({ lineId }: { readonly lineId: string }) {
  const [state, formAction, pending] = useActionState(openClosingDisputeAction, initialFormState);

  return (
    <details className="text-left">
      <summary className="cursor-pointer underline">Contestar</summary>
      <form action={formAction} className="mt-1 flex flex-col gap-1">
        <input type="hidden" name="lineId" value={lineId} />
        <textarea
          name="reason"
          required
          minLength={5}
          maxLength={500}
          rows={2}
          placeholder="O que diverge nesta linha?"
          className="w-full rounded border px-2 py-1 text-xs"
        />
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? 'Enviando…' : 'Enviar contestação'}
        </Button>
        <FormFeedback ok={state.ok} message={state.message} />
      </form>
    </details>
  );
}

/** Situação da contestação da linha; o formulário aparece só se a janela ainda estiver aberta. */
export function LineDisputeCell({
  line,
  canContest,
}: {
  readonly line: ReportLineDto;
  readonly canContest: boolean;
}) {
  if (line.dispute !== null) {
    const note = line.dispute.resolutionNote;
    return (
      <span className="text-xs">
        {DISPUTE_LABEL[line.dispute.status] ?? line.dispute.status}
        {note !== null && note.length > 0 && <> — {note}</>}
      </span>
    );
  }
  if (canContest) return <OpenDisputeForm lineId={line.id} />;
  return null;
}
