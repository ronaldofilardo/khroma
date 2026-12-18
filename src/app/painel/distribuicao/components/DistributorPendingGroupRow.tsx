'use client';

import { useState } from 'react';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { EquipmentRequestGroup } from '@/modules/equipment/domain/request-grouping-rules';
import type { EquipmentItemDto } from '../types';
import { RequestTableRow } from './RequestTableRow';

type GroupRowProps = {
  readonly group: EquipmentRequestGroup<EquipmentRequestDto>;
  readonly readyStock: readonly EquipmentItemDto[];
  readonly missingByRequestId: Readonly<Record<string, number>>;
  readonly onFulfill?: (target: EquipmentRequestDto) => void;
  readonly onFulfillKit?: (target: EquipmentRequestDto) => void;
  readonly onFulfillGroup?: (group: EquipmentRequestGroup<EquipmentRequestDto>) => void;
  readonly onReject?: (target: EquipmentRequestDto) => void;
  readonly onEscalate?: (target: EquipmentRequestDto, missingQuantity: number) => void;
};

function countMatchingStock(readyStock: readonly EquipmentItemDto[], req: EquipmentRequestDto): number {
  return readyStock.filter(
    (eq) => eq.status === 'ESTOQUE_GESTOR' && (eq.product.id === req.product.id || eq.product.code === req.product.code),
  ).length;
}

type GroupSummaryProps = {
  readonly group: EquipmentRequestGroup<EquipmentRequestDto>;
  readonly first: EquipmentRequestDto;
  readonly expanded: boolean;
  readonly canBatchFulfill: boolean;
  readonly onToggleExpand: () => void;
  readonly onFulfillGroup?: (group: EquipmentRequestGroup<EquipmentRequestDto>) => void;
};

function GroupSummaryRow({ group, first, expanded, canBatchFulfill, onToggleExpand, onFulfillGroup }: GroupSummaryProps) {
  return (
    <tr className="hover:bg-[var(--color-surface-subtle)] bg-[var(--surface-subtle)]/40">
      <td className="py-3">
        <button type="button" onClick={onToggleExpand} className="rounded border border-[var(--status-info-border)] bg-[var(--status-info-surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--status-info-text)] hover:bg-[var(--status-info-surface)]">
          {expanded ? '▾' : '▸'} {group.requests.length} pedidos
        </button>
      </td>
      <td className="py-3 text-[var(--color-text-secondary)]">{new Date(first.createdAt).toLocaleDateString('pt-BR')}</td>
      <td className="py-3 font-semibold text-[var(--color-text-primary)]">
        {first.requesterOrg?.name ?? 'Integrador'}
        {first.consumerAccount && <span className="block text-[11px] font-normal text-[var(--status-info-text)]">Cliente: <strong>{first.consumerAccount.name}</strong></span>}
      </td>
      <td className="py-3 font-semibold text-[var(--color-text-primary)]">{group.title}</td>
      <td className="py-3 font-mono font-bold text-[var(--color-text-primary)]">{group.fulfilledUnits > 0 ? `${group.pendingUnits}/${group.totalUnits} un` : `${group.totalUnits} un`}</td>
      <td className="py-3 text-[11px] text-[var(--color-text-secondary)] max-w-xs truncate">{group.serialNumbers.length > 0 ? `S/N: ${group.serialNumbers.join(', ')}` : (first.notes ?? '—')}</td>
      <td className="py-3 text-right">
        <div className="inline-flex items-center gap-1.5">
          {canBatchFulfill && onFulfillGroup && (
            <button type="button" onClick={() => onFulfillGroup(group)} className="rounded bg-[var(--accent-brand)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)]">Atender Kit</button>
          )}
          <button type="button" onClick={onToggleExpand} className="rounded border border-[var(--color-border-subtle)] px-2.5 py-1 text-[11px] font-semibold text-[var(--color-text-primary)] hover:bg-[var(--color-surface)]">{expanded ? 'Recolher' : 'Ver itens do pedido'}</button>
        </div>
      </td>
    </tr>
  );
}

export function DistributorPendingGroupRow({
  group, readyStock, missingByRequestId, onFulfill, onFulfillKit, onFulfillGroup, onReject, onEscalate,
}: GroupRowProps) {
  const [expanded, setExpanded] = useState(false);
  const first = group.requests[0];
  if (!first) return null;
  if (group.requests.length === 1) {
    return (
      <RequestTableRow
        requestRecord={first} matchingStockCount={countMatchingStock(readyStock, first)}
        missingQuantity={missingByRequestId[first.id] ?? 0}
        onFulfill={onFulfill} onFulfillKit={onFulfillKit} onReject={onReject} onEscalate={onEscalate}
      />
    );
  }
  const canBatchFulfill = Boolean(
    onFulfillGroup && group.requests.some((req) => req.status === 'PENDENTE' && !req.isKit && countMatchingStock(readyStock, req) > 0),
  );

  return (
    <>
      <GroupSummaryRow
        group={group} first={first} expanded={expanded} canBatchFulfill={canBatchFulfill}
        onToggleExpand={() => setExpanded((prev) => !prev)} onFulfillGroup={onFulfillGroup}
      />
      {expanded && group.requests.map((req) => (
        <RequestTableRow
          key={req.id} requestRecord={req} matchingStockCount={countMatchingStock(readyStock, req)}
          missingQuantity={missingByRequestId[req.id] ?? 0}
          onFulfill={onFulfill} onFulfillKit={onFulfillKit} onReject={onReject} onEscalate={onEscalate}
        />
      ))}
    </>
  );
}
