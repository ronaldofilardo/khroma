'use client';

import { useActionState } from 'react';
import { resolveEquipmentRequestAction } from '@/modules/equipment/server/equipment-request-actions';
import { initialRequestActionState } from '@/app/painel/equipamentos/types';

type Props = {
  readonly requestId: string;
  readonly dispatchFormId?: string;
  readonly availableCount: number;
  readonly reservedCount?: number;
  readonly selectedCount: number;
  readonly remaining: number;
  readonly isDispatchPending: boolean;
};

function RejectFeedbackBanner({ ok, message }: { readonly ok: boolean; readonly message: string }) {
  if (!message) return null;
  const tone = ok
    ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]'
    : 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]';
  return <div className={`rounded px-2 py-1 text-[11px] font-semibold ${tone}`}>{message}</div>;
}

export function DistributorOrderRowActions({
  requestId, dispatchFormId, availableCount, reservedCount = 0, selectedCount, remaining, isDispatchPending,
}: Props) {
  const [rejectState, rejectAction, isRejectPending] = useActionState(
    resolveEquipmentRequestAction,
    initialRequestActionState,
  );
  const isBusy = isDispatchPending || isRejectPending;
  const noSelection = selectedCount === 0;
  const freeCount = Math.max(0, availableCount - reservedCount);
  const stockSummary = reservedCount > 0
    ? `${reservedCount} res. · ${freeCount} livre(s) · ${selectedCount}/${remaining} sel.`
    : `${selectedCount}/${remaining} sel. · ${availableCount} disp.`;

  return (
    <div className="flex flex-col gap-1.5 pt-1.5 border-t border-[var(--color-border-subtle)]">
      <RejectFeedbackBanner ok={rejectState.ok} message={rejectState.message} />
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <span className="text-[10px] text-[var(--color-text-secondary)] tabular-nums">
          {stockSummary}
        </span>
        <div className="flex items-center gap-1.5">
          <form action={rejectAction}>
            <input type="hidden" name="requestId" value={requestId} />
            <input type="hidden" name="status" value="RECUSADO" />
            <input type="hidden" name="responseNotes" value="Recusado pelo Suporte Central" />
            <button
              type="submit"
              disabled={isBusy}
              className="rounded border border-[var(--status-danger-border)] px-2.5 py-1 text-[11px] font-semibold text-[var(--status-danger-text)] hover:bg-[var(--status-danger-surface)] disabled:opacity-50"
            >
              {isRejectPending ? 'Recusando...' : 'Recusar'}
            </button>
          </form>
          {dispatchFormId && (
            <button
              type="submit"
              form={dispatchFormId}
              disabled={isBusy || noSelection}
              className="rounded bg-[var(--accent-brand)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)] disabled:opacity-50 transition-colors"
            >
              {isDispatchPending ? 'Enviando...' : `Enviar (${selectedCount}/${remaining})`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
