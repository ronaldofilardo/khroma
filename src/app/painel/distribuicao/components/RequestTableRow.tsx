'use client';

import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import { RequestCodeBadge } from '@/app/painel/components/RequestCodeBadge';
import type { ResolveModalTarget } from './ResolveRequestModal';
import { RequestStockBadge } from './RequestStockBadge';
import { RequestRowAction } from './RequestRowAction';

type RowProps = {
  readonly requestRecord: EquipmentRequestDto;
  readonly matchingStockCount?: number;
  readonly missingQuantity?: number;
  readonly onFulfill?: (target: EquipmentRequestDto) => void;
  readonly onFulfillKit?: (target: EquipmentRequestDto) => void;
  readonly onReject?: (target: EquipmentRequestDto) => void;
  readonly onSelect?: (target: ResolveModalTarget) => void;
  readonly onEscalate?: (target: EquipmentRequestDto, missingQuantity: number) => void;
};

function formatQuantityLabel(quantity: number, fulfilledCount: number): string {
  return fulfilledCount > 0 ? `${Math.max(0, quantity - fulfilledCount)}/${quantity} un` : `${quantity} un`;
}

function RequestRequesterCell({ requestRecord }: { readonly requestRecord: EquipmentRequestDto }) {
  return (
    <td className="py-3 font-semibold text-[var(--color-text-primary)]">
      {requestRecord.requesterOrg?.name ?? 'Integrador'}
      {requestRecord.isKit && requestRecord.consumerAccount && (
        <span className="block text-[11px] font-normal text-[var(--status-info-text)]">
          Cliente: <strong>{requestRecord.consumerAccount.name}</strong>
        </span>
      )}
    </td>
  );
}

function RequestProductCell({ requestRecord }: { readonly requestRecord: EquipmentRequestDto }) {
  return (
    <td className="py-3 text-[var(--color-text-primary)]">
      {requestRecord.product.code} — {requestRecord.product.name}
      {requestRecord.isKit && (
        <span className="inline-block ml-1.5 rounded bg-[var(--status-info-surface)] text-[var(--status-info-text)] px-1.5 py-0.5 text-[10px] font-bold">
          KIT (+{requestRecord.kitCamerasCount ?? 4} Câms)
        </span>
      )}
      {requestRecord.isKit && requestRecord.kitCameraProduct && (
        <span className="block text-[11px] text-[var(--color-text-secondary)]">
          Câmera: {requestRecord.kitCameraProduct.code} — {requestRecord.kitCameraProduct.name}
        </span>
      )}
    </td>
  );
}

export function RequestTableRow({
  requestRecord, matchingStockCount, missingQuantity, onFulfill, onFulfillKit, onReject, onSelect, onEscalate,
}: RowProps) {
  const isPending = requestRecord.status === 'PENDENTE';
  const fulfilledCount = requestRecord._count?.fulfillments ?? 0;
  const remaining = Math.max(0, requestRecord.quantity - fulfilledCount);

  const handleAttend = () => {
    if (requestRecord.isKit && onFulfillKit) onFulfillKit(requestRecord);
    else if (!requestRecord.isKit && onFulfill) onFulfill(requestRecord);
  };

  const handleReject = () => {
    if (onReject) onReject(requestRecord);
    else if (onSelect) {
      onSelect({
        id: requestRecord.id, status: 'RECUSADO',
        requesterName: requestRecord.requesterOrg?.name ?? 'Integrador',
        productName: requestRecord.product.name, quantity: remaining,
      });
    }
  };

  return (
    <tr className="hover:bg-[var(--color-surface-subtle)]">
      <td className="py-3">
        <RequestCodeBadge
          code={requestRecord.requestCode}
          originCode={requestRecord.originRequest?.requestCode}
          escalatedCode={requestRecord.escalatedRequests?.[0]?.requestCode}
        />
      </td>
      <td className="py-3 text-[var(--color-text-secondary)]">{new Date(requestRecord.createdAt).toLocaleDateString('pt-BR')}</td>
      <RequestRequesterCell requestRecord={requestRecord} />
      <RequestProductCell requestRecord={requestRecord} />
      <td className="py-3">
        <span className="font-mono font-bold text-[var(--color-text-primary)]">{formatQuantityLabel(requestRecord.quantity, fulfilledCount)}</span>
        <RequestStockBadge isPending={isPending} matchingStockCount={matchingStockCount} quantity={remaining} />
      </td>
      <td className="py-3 text-[var(--color-text-secondary)] text-[11px] max-w-xs truncate">{requestRecord.notes ?? '—'}</td>
      <td className="py-3 text-right">
        <RequestRowAction
          requestRecord={requestRecord}
          attendDisabled={requestRecord.isKit === true && !onFulfillKit}
          missingQuantity={missingQuantity}
          onAttend={(requestRecord.isKit ? onFulfillKit : onFulfill) ? handleAttend : undefined}
          onReject={onReject || onSelect ? handleReject : undefined}
          onEscalate={onEscalate && missingQuantity ? () => onEscalate(requestRecord, missingQuantity) : undefined}
        />
      </td>
    </tr>
  );
}
