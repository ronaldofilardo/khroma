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
  readonly onReject?: () => void;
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
  const btnTone = requestRecord.isKit ? 'bg-[var(--accent-brand)] hover:bg-[var(--accent-brand-hover)]' : 'bg-[var(--accent-brand)] hover:bg-[var(--accent-brand-hover)]';
  return (
    <div className="flex flex-wrap justify-end gap-1.5">
      {typeof missingQuantity === 'number' && missingQuantity > 0 && onEscalate && (
        <button
          type="button"
          onClick={onEscalate}
          className="rounded bg-[var(--status-pending-text)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-inverse)] hover:bg-[var(--status-pending-text)] transition-colors"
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
          className={`rounded px-2.5 py-1 text-[11px] font-semibold text-[var(--text-inverse)] disabled:opacity-40 disabled:cursor-not-allowed ${btnTone}`}
        >
          {requestRecord.isKit ? '🛠️ Montar Kit' : 'Atender'}
        </button>
      )}
      {onReject && (
        <button
          type="button"
          onClick={onReject}
          className="rounded border border-[var(--status-danger-border)] px-2 py-1 text-[11px] font-semibold text-[var(--status-danger-text)] hover:bg-[var(--status-danger-surface)]"
        >
          Recusar
        </button>
      )}
    </div>
  );
}
