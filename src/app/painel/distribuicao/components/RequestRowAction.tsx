'use client';

import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import { RequestStatusBadge } from './RequestStatusBadge';

export function RequestRowAction({
  requestRecord,
  attendDisabled,
  missingQuantity,
  onAttend,
  onReject,
  onEscalate,
}: {
  readonly requestRecord: EquipmentRequestDto;
  readonly attendDisabled: boolean;
  readonly missingQuantity?: number;
  readonly onAttend?: () => void;
  readonly onReject: () => void;
  readonly onEscalate?: () => void;
}) {
  if (requestRecord.status !== 'PENDENTE') {
    return (
      <RequestStatusBadge
        status={requestRecord.status}
        resolvedAt={requestRecord.resolvedAt}
        responseNotes={requestRecord.responseNotes}
      />
    );
  }
  const btnTone = requestRecord.isKit ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-emerald-600 hover:bg-emerald-700';
  return (
    <div className="flex flex-wrap justify-end gap-1.5">
      {typeof missingQuantity === 'number' && missingQuantity > 0 && onEscalate && (
        <button
          type="button"
          onClick={onEscalate}
          className="rounded bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-700 transition-colors"
        >
          Pedir ao Suporte ({missingQuantity})
        </button>
      )}
      {onAttend && (
        <button
          type="button"
          onClick={onAttend}
          disabled={attendDisabled}
          title={attendDisabled ? 'Montagem de kit disponível apenas no Gestor Distribuidor' : undefined}
          className={`rounded px-2.5 py-1 text-[11px] font-semibold text-white disabled:opacity-40 disabled:cursor-not-allowed ${btnTone}`}
        >
          {requestRecord.isKit ? '🛠️ Montar Kit' : 'Atender'}
        </button>
      )}
      <button
        type="button"
        onClick={onReject}
        className="rounded border border-red-300 px-2 py-1 text-[11px] font-semibold text-red-500 hover:bg-red-50"
      >
        Recusar
      </button>
    </div>
  );
}
