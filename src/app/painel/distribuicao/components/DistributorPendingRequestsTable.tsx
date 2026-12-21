'use client';

import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import {
  groupEquipmentRequests,
  type EquipmentRequestGroup,
} from '@/modules/equipment/domain/request-grouping-rules';
import type { EquipmentItemDto } from '../types';
import { DistributorPendingGroupRow } from './DistributorPendingGroupRow';
import { RequestTableHeader } from './RequestTableHeader';

export function DistributorPendingRequestsTable({
  pendingRequests,
  readyStock,
  inTransitStock = [],
  missingByRequestId,
  onFulfill,
  onFulfillKit,
  onFulfillGroup,
  onReject,
  onEscalate,
}: {
  readonly pendingRequests: readonly EquipmentRequestDto[];
  readonly readyStock: readonly EquipmentItemDto[];
  readonly inTransitStock?: readonly EquipmentItemDto[];
  readonly missingByRequestId: Readonly<Record<string, number>>;
  readonly onFulfill?: (target: EquipmentRequestDto) => void;
  readonly onFulfillKit?: (target: EquipmentRequestDto) => void;
  readonly onFulfillGroup?: (group: EquipmentRequestGroup<EquipmentRequestDto>) => void;
  readonly onReject?: (target: EquipmentRequestDto) => void;
  readonly onEscalate?: (target: EquipmentRequestDto, missingQuantity: number) => void;
}) {
  if (pendingRequests.length === 0) {
    return (
      <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-6 text-center text-xs text-[var(--color-text-muted)]">
        Nenhum pedido pendente de integradores no momento.
      </div>
    );
  }

  const groupedRequests = groupEquipmentRequests(pendingRequests);

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <RequestTableHeader />
        <tbody className="divide-y divide-[var(--color-border-subtle)]">
          {groupedRequests.map((group) => (
            <DistributorPendingGroupRow
              key={group.groupKey}
              group={group}
              readyStock={readyStock}
              inTransitStock={inTransitStock}
              missingByRequestId={missingByRequestId}
              onFulfill={onFulfill}
              onFulfillKit={onFulfillKit}
              onFulfillGroup={onFulfillGroup}
              onReject={onReject}
              onEscalate={onEscalate}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
