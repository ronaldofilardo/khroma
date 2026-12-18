'use client';

import { useState } from 'react';
import type { EquipmentRequestGroup } from '@/modules/equipment/domain/request-grouping-rules';
import { type DispatchShipmentStatus } from '@/modules/equipment/domain/suporte-dispatch-status-rules';
import {
  hasGroupMissingInvoice,
  resolveGroupShipmentStatus,
} from '@/modules/equipment/domain/suporte-dispatch-group-status';
import { RequestCodeBadge } from '@/app/painel/components/RequestCodeBadge';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import { SuporteDispatchRowDetails } from './SuporteDispatchRowDetails';
import { DestinationCell, InvoiceBadgeCell, resolveM4Badge, SerialsSummaryCell } from './SuporteDispatchRowCells';

const STATUS_BADGE: Record<DispatchShipmentStatus, string> = {
  PENDENTE: 'bg-[var(--status-pending-surface)] text-[var(--status-pending-text)] border-[var(--status-pending-border)]',
  EM_TRANSITO: 'bg-[var(--status-info-surface)] text-[var(--status-info-text)] border-[var(--status-info-border)]',
  ENTREGUE: 'bg-[var(--status-active-surface)] text-[var(--status-active-text)] border-[var(--status-active-border)]',
  RECUSADO: 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)] border-[var(--status-danger-border)]',
  CANCELADO: 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] border-[var(--border-strong)]',
};

const SHIPMENT_STATUS_LABEL: Record<DispatchShipmentStatus, string> = {
  PENDENTE: 'Pendente',
  EM_TRANSITO: 'Em Trânsito',
  ENTREGUE: 'Entregue',
  RECUSADO: 'Não liberado',
  CANCELADO: 'Cancelado',
};

export function SuporteDispatchRow({
  group,
  onFulfill,
  onReject,
}: {
  readonly group: EquipmentRequestGroup<EquipmentRequestDto>;
  readonly onFulfill: (req: EquipmentRequestDto) => void;
  readonly onReject: (req: EquipmentRequestDto) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const primary = group.requests[0];
  if (!primary) return null;

  const shipmentStatus = resolveGroupShipmentStatus(group.requests);
  const invoices = [...new Set(group.requests.flatMap((req) => req.dispatchInvoiceNumbers ?? []))];
  const isMissingInvoice = hasGroupMissingInvoice(group.requests);
  const hasGroupPending = group.requests.length > 1 && group.requests.some((req) => req.status === 'PENDENTE');
  const canActInline = primary.status === 'PENDENTE' && group.requests.length === 1;

  return (
    <>
      <tr className="hover:bg-[var(--color-surface-subtle)]">
        <td className="py-3">
          <RequestCodeBadge code={primary.requestCode} originCode={primary.originRequest?.requestCode} escalatedCode={primary.escalatedRequests?.[0]?.requestCode} />
          <div className="text-[11px] text-[var(--color-text-secondary)] mt-0.5">
            {new Date(primary.createdAt).toLocaleDateString('pt-BR')}
            {group.requests.length > 1 ? ` · ${group.requests.length} pedidos` : ''}
          </div>
        </td>
        <DestinationCell primary={primary} />
        <td className="py-3">
          <div className="font-medium text-[var(--color-text-primary)]">{group.title}</div>
          <div className="text-[11px] font-mono text-[var(--color-text-secondary)]">{group.fulfilledUnits}/{group.totalUnits} un</div>
        </td>
        <td className="py-3 font-mono text-[11px]"><SerialsSummaryCell serialNumbers={group.serialNumbers} /></td>
        <td className="py-3 font-mono text-[11px]"><InvoiceBadgeCell invoices={invoices} isMissingInvoice={isMissingInvoice} /></td>
        <td className="py-3 space-y-1">
          <span className={`inline-block rounded border px-2 py-0.5 text-[10px] font-bold ${STATUS_BADGE[shipmentStatus]}`}>
            {SHIPMENT_STATUS_LABEL[shipmentStatus]}
          </span>
          <div className="text-[10px] text-[var(--status-info-text)]">{resolveM4Badge(primary)}</div>
        </td>
        <td className="py-3 text-right">
          <div className="inline-flex items-center gap-1.5">
            {canActInline && (
              <>
                <button type="button" disabled={Boolean(primary.isKit)} onClick={() => onFulfill(primary)} className="rounded bg-[var(--accent-brand)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)] disabled:opacity-40">Atender</button>
                <button type="button" onClick={() => onReject(primary)} className="rounded border border-[var(--status-danger-border)] px-2 py-1 text-[11px] font-semibold text-[var(--status-danger-text)] hover:bg-[var(--status-danger-surface)]">Recusar</button>
              </>
            )}
            {hasGroupPending && !expanded && (
              <button type="button" onClick={() => setExpanded(true)} className="rounded bg-[var(--status-pending-text)] px-2 py-1 text-[11px] font-semibold text-[var(--text-inverse)] hover:bg-[var(--status-pending-text)]">
                Pendentes
              </button>
            )}
            <button type="button" onClick={() => setExpanded((prev) => !prev)} aria-expanded={expanded} className="rounded border border-[var(--color-border-subtle)] px-2 py-1 text-[11px] font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
              {expanded ? 'Ocultar' : 'Detalhes'}
            </button>
          </div>
        </td>
      </tr>
      {expanded && <SuporteDispatchRowDetails requests={group.requests} onFulfill={onFulfill} onReject={onReject} />}
    </>
  );
}
