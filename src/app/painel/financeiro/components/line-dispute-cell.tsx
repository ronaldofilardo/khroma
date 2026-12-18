'use client';

import { useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import {
  openClosingDisputeAction,
  withdrawClosingDisputeAction,
} from '@/app/painel/financeiro/closing-dispute-actions';
import {
  DISPUTE_REASON_CODES,
  DISPUTE_REASON_LABELS,
} from '@/modules/billing/domain/closing-dispute-reason-rules';
import { initialFormState } from '@/lib/form-state';
import type { ReportLineDto } from '@/app/painel/financeiro/dto';

const DISPUTE_LABEL: Readonly<Record<string, string>> = {
  ABERTA: 'Em contestação',
  CONFIRMADA: 'Linha confirmada',
  CANCELADA: 'Linha cancelada',
};

function OpenDisputeForm({ lineId }: { readonly lineId: string }) {
  const [state, formAction, pending] = useActionState(openClosingDisputeAction, initialFormState);

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="lineId" value={lineId} />
      <div className="flex items-center gap-1.5">
        <Button type="submit" size="sm" variant="outline" disabled={pending}>
          {pending ? 'Contestando…' : 'Contestar'}
        </Button>
      </div>
      <details className="text-left">
        <summary className="cursor-pointer text-[11px] text-[var(--text-muted)] underline">
          Alterar motivo
        </summary>
        <div className="mt-1 flex flex-col gap-1">
          <select
            name="reasonCode"
            defaultValue="LICENCA_INATIVA"
            aria-label="Motivo da contestação"
            className="rounded border px-2 py-1 text-xs"
          >
            {DISPUTE_REASON_CODES.map((code) => (
              <option key={code} value={code}>
                {DISPUTE_REASON_LABELS[code]}
              </option>
            ))}
          </select>
          <input
            type="text"
            name="reason"
            maxLength={500}
            placeholder="Detalhe opcional"
            className="w-full rounded border px-2 py-1 text-xs"
          />
        </div>
      </details>
      <FormFeedback ok={state.ok} message={state.message} />
    </form>
  );
}

function WithdrawDisputeButton({ disputeId }: { readonly disputeId: string }) {
  const [state, formAction, pending] = useActionState(withdrawClosingDisputeAction, initialFormState);

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="disputeId" value={disputeId} />
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {pending ? 'Desfazendo…' : 'Desfazer'}
      </Button>
      <FormFeedback ok={state.ok} message={state.message} />
    </form>
  );
}

/** Situação da contestação da linha; 1 clique para contestar ou desfazer dentro da janela. */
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
      <div className="inline-flex flex-col items-end gap-1 text-xs">
        <span>
          {DISPUTE_LABEL[line.dispute.status] ?? line.dispute.status}
          {note !== null && note.length > 0 && <> — {note}</>}
        </span>
        {line.dispute.status === 'ABERTA' && canContest && (
          <WithdrawDisputeButton disputeId={line.dispute.id} />
        )}
      </div>
    );
  }
  if (canContest) return <OpenDisputeForm lineId={line.id} />;
  return null;
}
