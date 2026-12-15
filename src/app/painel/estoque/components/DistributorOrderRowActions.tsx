'use client';

import { useActionState, useState } from 'react';
import { resolveEquipmentRequestAction } from '@/modules/equipment/server/equipment-request-actions';
import { initialRequestActionState } from '@/app/painel/equipamentos/types';
import { ReserveAndSendComodatoModal } from './ReserveAndSendComodatoModal';

type Props = {
  readonly requestId: string;
  readonly dispatchFormId?: string;
  readonly availableCount: number;
  readonly selectedCount: number;
  readonly remaining: number;
  readonly isDispatchPending: boolean;
  readonly hasIntegratorOrigin?: boolean;
  readonly selectedSerials?: readonly string[];
  readonly productLabel?: string;
};

function RejectFeedbackBanner({ ok, message }: { readonly ok: boolean; readonly message: string }) {
  if (!message) return null;
  const tone = ok
    ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]'
    : 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]';
  return <div className={`rounded p-2 text-xs font-semibold ${tone}`}>{message}</div>;
}

export function DistributorOrderRowActions({
  requestId, dispatchFormId, availableCount, selectedCount, remaining, isDispatchPending,
  hasIntegratorOrigin = false, selectedSerials = [], productLabel = '',
}: Props) {
  const [boletoOpen, setBoletoOpen] = useState(false);
  const [rejectState, rejectAction, isRejectPending] = useActionState(
    resolveEquipmentRequestAction,
    initialRequestActionState,
  );
  const isBusy = isDispatchPending || isRejectPending;
  const noSelection = selectedCount === 0;

  return (
    <div className="flex flex-col gap-2">
      <RejectFeedbackBanner ok={rejectState.ok} message={rejectState.message} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] text-[var(--color-text-secondary)]">
          {availableCount} disponível(is) no estoque central · {selectedCount}/{remaining} selecionado(s)
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <form action={rejectAction}>
            <input type="hidden" name="requestId" value={requestId} />
            <input type="hidden" name="status" value="RECUSADO" />
            <input type="hidden" name="responseNotes" value="Recusado pelo Suporte Central" />
            <button
              type="submit"
              disabled={isBusy}
              className="rounded border border-[var(--status-danger-border)] px-3 py-1.5 text-xs font-semibold text-[var(--status-danger-text)] hover:bg-[var(--status-danger-surface)] disabled:opacity-50"
            >
              {isRejectPending ? 'Recusando...' : 'Recusar'}
            </button>
          </form>
          {hasIntegratorOrigin && (
            <button
              type="button"
              disabled={isBusy || noSelection}
              onClick={() => setBoletoOpen(true)}
              className="rounded border border-[var(--status-info-border)] bg-[var(--status-info-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--status-info-text)] hover:opacity-90 disabled:opacity-50"
            >
              Reservar S/N e Enviar Boleto
            </button>
          )}
          {dispatchFormId && (
            <button
              type="submit"
              form={dispatchFormId}
              disabled={isBusy || noSelection}
              className="rounded bg-[var(--accent-brand)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)] disabled:opacity-50 transition-colors"
            >
              {isDispatchPending ? 'Enviando...' : `Confirmar S/N e Enviar (${selectedCount}/${remaining})`}
            </button>
          )}
        </div>
      </div>
      {boletoOpen && (
        <ReserveAndSendComodatoModal
          isOpen={boletoOpen}
          requestId={requestId}
          productLabel={productLabel}
          selectedSerials={selectedSerials}
          onClose={() => setBoletoOpen(false)}
        />
      )}
    </div>
  );
}
