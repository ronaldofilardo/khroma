'use client';

import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { KitStockBreakdown } from '@/modules/equipment/domain/kit-stock-shortage-rules';
import { RequestCodeBadge } from '@/app/painel/components/RequestCodeBadge';
import type { ResolveModalTarget } from './ResolveRequestModal';
import { RequestStockBadge } from './RequestStockBadge';
import { RequestRowAction } from './RequestRowAction';
import {
  formatRequestQuantityLabel,
  RequestProductCell,
  RequestRequesterCell,
} from './RequestTableCells';

type RowProps = {
  readonly requestRecord: EquipmentRequestDto;
  readonly matchingStockCount?: number;
  readonly kitBreakdown?: KitStockBreakdown | null;
  readonly missingQuantity?: number;
  readonly onFulfill?: (target: EquipmentRequestDto) => void;
  readonly onFulfillKit?: (target: EquipmentRequestDto) => void;
  readonly onReject?: (target: EquipmentRequestDto) => void;
  readonly onSelect?: (target: ResolveModalTarget) => void;
  readonly onEscalate?: (target: EquipmentRequestDto, missingQuantity: number) => void;
};

export function RequestTableRow({
  requestRecord, matchingStockCount, kitBreakdown, missingQuantity, onFulfill, onFulfillKit, onReject, onSelect, onEscalate,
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
        <span className="font-mono font-bold text-[var(--color-text-primary)]">
          {formatRequestQuantityLabel(requestRecord.quantity, fulfilledCount, requestRecord.isKit)}
        </span>
        <RequestStockBadge
          isPending={isPending}
          matchingStockCount={matchingStockCount}
          quantity={remaining}
          kitBreakdown={kitBreakdown}
        />
      </td>
      <td className="py-3 text-[var(--color-text-secondary)] text-[11px] max-w-xs truncate">{requestRecord.notes ?? '—'}</td>
      <td className="py-3 text-right">
        <RequestRowAction
          requestRecord={requestRecord}
          attendDisabled={requestRecord.isKit === true && !onFulfillKit}
          missingQuantity={missingQuantity}
          kitCanAssemble={kitBreakdown?.canAssembleAtLeastOne}
          onAttend={(requestRecord.isKit ? onFulfillKit : onFulfill) ? handleAttend : undefined}
          onReject={onReject || onSelect ? handleReject : undefined}
          onEscalate={onEscalate && missingQuantity ? () => onEscalate(requestRecord, missingQuantity) : undefined}
        />
      </td>
    </tr>
  );
}
