'use client';

import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { EquipmentItemDto } from '../types';
import { RequestTableHeader } from './RequestTableHeader';
import { RequestTableRow } from './RequestTableRow';

export function DistributorPendingRequestsTable({
  pendingRequests,
  readyStock,
  missingByRequestId,
  onFulfill,
  onFulfillKit,
  onReject,
  onEscalate,
}: {
  readonly pendingRequests: readonly EquipmentRequestDto[];
  readonly readyStock: readonly EquipmentItemDto[];
  readonly missingByRequestId: Readonly<Record<string, number>>;
  readonly onFulfill: (target: EquipmentRequestDto) => void;
  readonly onFulfillKit: (target: EquipmentRequestDto) => void;
  readonly onReject: (target: EquipmentRequestDto) => void;
  readonly onEscalate?: (target: EquipmentRequestDto, missingQuantity: number) => void;
}) {
  if (pendingRequests.length === 0) {
    return (
      <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-6 text-center text-xs text-[var(--color-text-muted)]">
        Nenhum pedido pendente de integradores no momento.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <RequestTableHeader />
        <tbody className="divide-y divide-[var(--color-border-subtle)]">
          {pendingRequests.map((requestRecord) => {
            const matchingStockCount = readyStock.filter(
              (eq) => eq.status === 'ESTOQUE_GESTOR' && (eq.product.id === requestRecord.product.id || eq.product.code === requestRecord.product.code),
            ).length;

            return (
              <RequestTableRow
                key={requestRecord.id}
                requestRecord={requestRecord}
                matchingStockCount={matchingStockCount}
                missingQuantity={missingByRequestId[requestRecord.id] ?? 0}
                onFulfill={onFulfill}
                onFulfillKit={onFulfillKit}
                onReject={onReject}
                onEscalate={onEscalate}
              />
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
