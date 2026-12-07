'use client';

import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { ResolveModalTarget } from './ResolveRequestModal';
import { RequestStockBadge } from './RequestStockBadge';
import { RequestStatusBadge } from './RequestStatusBadge';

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
            👤 Cliente: <strong>{requestRecord.consumerAccount.name}</strong>
          </span>
        )}
      </td>
      <td className="py-3 text-[var(--color-text-primary)]">
        {requestRecord.product.code} — {requestRecord.product.name}
        {requestRecord.isCombo && (
          <span className="inline-block ml-1.5 rounded bg-indigo-500/20 text-indigo-300 px-1.5 py-0.5 text-[10px] font-bold">
            PERSONALIZAÇÃO (+{requestRecord.comboCamerasCount ?? 4} Câms)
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
              {requestRecord.isCombo ? '🛠️ Montar Personalização' : 'Atender'}
            </button>
            <button type="button" onClick={handleReject} className="rounded border border-red-300 px-2 py-1 text-[11px] font-semibold text-red-500 hover:bg-red-50">Recusar</button>
          </div>
        ) : (
          <RequestStatusBadge
            status={requestRecord.status}
            resolvedAt={requestRecord.resolvedAt}
            responseNotes={requestRecord.responseNotes}
          />
        )}
      </td>
    </tr>
  );
}
