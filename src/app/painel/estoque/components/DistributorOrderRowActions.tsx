'use client';

import { useActionState } from 'react';
import { resolveEquipmentRequestAction } from '@/modules/equipment/server/equipment-request-actions';
import { initialRequestActionState } from '@/app/painel/equipamentos/types';

type Props = {
  readonly requestId: string;
  readonly dispatchFormId?: string;
  readonly availableCount: number;
  readonly selectedCount: number;
  readonly remaining: number;
  readonly isDispatchPending: boolean;
};

export function DistributorOrderRowActions({
  requestId,
  dispatchFormId,
  availableCount,
  selectedCount,
  remaining,
  isDispatchPending,
}: Props) {
  const [rejectState, rejectAction, isRejectPending] = useActionState(
    resolveEquipmentRequestAction,
    initialRequestActionState,
  );

  return (
    <div className="flex flex-col gap-2">
      {rejectState.message && (
        <div className={`rounded p-2 text-xs font-semibold ${rejectState.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>
          {rejectState.message}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] text-[var(--color-text-secondary)]">
          {availableCount} disponível(is) no estoque central · {selectedCount}/{remaining} selecionado(s)
        </span>
        <div className="flex items-center gap-2">
          <form action={rejectAction}>
            <input type="hidden" name="requestId" value={requestId} />
            <input type="hidden" name="status" value="RECUSADO" />
            <input type="hidden" name="responseNotes" value="Recusado pelo Suporte Central" />
            <button
              type="submit"
              disabled={isRejectPending || isDispatchPending}
              className="rounded border border-red-400/50 px-3 py-1.5 text-xs font-semibold text-red-400 hover:bg-red-500/10 disabled:opacity-50"
            >
              {isRejectPending ? 'Recusando...' : 'Recusar'}
            </button>
          </form>
          {dispatchFormId && (
            <button
              type="submit"
              form={dispatchFormId}
              disabled={isDispatchPending || isRejectPending || selectedCount === 0}
              className="rounded bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors"
            >
              {isDispatchPending ? 'Enviando...' : `Confirmar S/N e Enviar (${selectedCount}/${remaining})`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
