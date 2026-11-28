'use client';

import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { ResolveModalTarget } from './ResolveRequestModal';
import { RequestStockBadge } from './RequestStockBadge';

type RowProps = {
  readonly requestRecord: EquipmentRequestDto;
  readonly matchingStockCount?: number;
  readonly onFulfill?: (target: EquipmentRequestDto) => void;
  readonly onFulfillCombo?: (target: EquipmentRequestDto) => void;
  readonly onReject?: (target: EquipmentRequestDto) => void;
  readonly onSelect?: (target: ResolveModalTarget) => void;
};

export function RequestTableRow({
  requestRecord, matchingStockCount, onFulfill, onFulfillCombo, onReject, onSelect,
}: RowProps) {
  const isPending = requestRecord.status === 'PENDENTE';

  const handleAttend = () => {
    if (requestRecord.isCombo && onFulfillCombo) {
      onFulfillCombo(requestRecord);
    } else if (onFulfill) {
      onFulfill(requestRecord);
    } else if (onSelect) {
      onSelect({
        id: requestRecord.id, status: 'ATENDIDO',
        requesterName: requestRecord.requesterOrg?.name ?? 'Integrador',
        productName: requestRecord.product.name, quantity: requestRecord.quantity,
      });
    }
  };

  const handleReject = () => {
    if (onReject) {
      onReject(requestRecord);
    } else if (onSelect) {
      onSelect({
        id: requestRecord.id, status: 'RECUSADO',
        requesterName: requestRecord.requesterOrg?.name ?? 'Integrador',
        productName: requestRecord.product.name, quantity: requestRecord.quantity,
      });
    }
  };

  return (
    <tr className="hover:bg-[var(--color-surface-subtle)]">
      <td className="py-3 text-[var(--color-text-secondary)]">{new Date(requestRecord.createdAt).toLocaleDateString('pt-BR')}</td>
      <td className="py-3 font-semibold text-[var(--color-text-primary)]">
        {requestRecord.requesterOrg?.name ?? 'Integrador'}
        {requestRecord.isCombo && requestRecord.consumerAccount && (
          <span className="block text-[11px] font-normal text-indigo-400">
            👤 Consumidor: <strong>{requestRecord.consumerAccount.name}</strong>
          </span>
        )}
      </td>
      <td className="py-3 text-[var(--color-text-primary)]">
        {requestRecord.product.code} — {requestRecord.product.name}
        {requestRecord.isCombo && (
          <span className="inline-block ml-1.5 rounded bg-indigo-500/20 text-indigo-300 px-1.5 py-0.5 text-[10px] font-bold">
            COMBO (+{requestRecord.comboCamerasCount ?? 4} Câms)
          </span>
        )}
      </td>
      <td className="py-3">
        <span className="font-mono font-bold text-[var(--color-text-primary)]">{requestRecord.quantity} un</span>
        <RequestStockBadge isPending={isPending} matchingStockCount={matchingStockCount} quantity={requestRecord.quantity} />
      </td>
      <td className="py-3 text-[var(--color-text-secondary)] text-[11px] max-w-xs truncate">{requestRecord.notes ?? '—'}</td>
      <td className="py-3 text-right">
        {isPending ? (
          <div className="flex justify-end gap-1.5">
            <button
              type="button"
              onClick={handleAttend}
              className={`rounded px-2.5 py-1 text-[11px] font-semibold text-white ${
                requestRecord.isCombo ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              {requestRecord.isCombo ? '🛠️ Montar Combo' : 'Atender'}
            </button>
            <button type="button" onClick={handleReject} className="rounded border border-red-300 px-2 py-1 text-[11px] font-semibold text-red-500 hover:bg-red-50">Recusar</button>
          </div>
        ) : (
          <div>
            <span className={`rounded px-2 py-0.5 text-[10px] font-bold ${requestRecord.status === 'ATENDIDO' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
              {requestRecord.status}
            </span>
            {requestRecord.responseNotes && (
              <span className="block mt-0.5 text-[10px] text-[var(--color-text-secondary)] italic">{requestRecord.responseNotes}</span>
            )}
          </div>
        )}
      </td>
    </tr>
  );
}
