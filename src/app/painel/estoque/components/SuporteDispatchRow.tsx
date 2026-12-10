'use client';

import { useState } from 'react';
import type { EquipmentRequestGroup } from '@/modules/equipment/domain/request-grouping-rules';
import { resolveDispatchShipmentStatus, type DispatchShipmentStatus } from '@/modules/equipment/domain/suporte-dispatch-status-rules';
import { RequestCodeBadge } from '@/app/painel/components/RequestCodeBadge';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import { SuporteDispatchRowDetails } from './SuporteDispatchRowDetails';

const STATUS_BADGE: Record<DispatchShipmentStatus, string> = {
  PENDENTE: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  EM_TRANSITO: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  ENTREGUE: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  RECUSADO: 'bg-red-500/15 text-red-300 border-red-500/30',
  CANCELADO: 'bg-zinc-500/15 text-zinc-400 border-zinc-500/30',
};

function resolveM4Badge(primary: EquipmentRequestDto): string {
  if (primary.comodatoChargeSummary) {
    return `Comodato ${primary.comodatoChargeSummary.status} (${primary.comodatoChargeSummary.installmentsCount}x)`;
  }
  if (!primary.requesterOrg?.isDistributor) return 'M4: Emitido no despacho';
  return primary.originRequest ? 'M4: Vinculado ao Integrador' : 'M4: Ao enviar ao Integrador';
}

function InvoiceBadgeCell({ invoices, isMissingInvoice }: { readonly invoices: readonly string[]; readonly isMissingInvoice: boolean }) {
  if (invoices.length > 0) {
    return <span className="rounded bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 text-emerald-300">{invoices.join(', ')}</span>;
  }
  if (isMissingInvoice) {
    return <span className="rounded bg-rose-500/15 border border-rose-500/30 px-2 py-0.5 text-rose-300 font-semibold">Sem NF</span>;
  }
  return <span>—</span>;
}

function SerialsSummaryCell({ serialNumbers }: { readonly serialNumbers: readonly string[] }) {
  if (serialNumbers.length === 0) return <span>—</span>;
  const suffix = serialNumbers.length > 2 ? ` +${serialNumbers.length - 2}` : '';
  return <span className="text-[var(--color-text-primary)]">{serialNumbers.slice(0, 2).join(', ')}{suffix}</span>;
}

function DestinationCell({ primary }: { readonly primary: EquipmentRequestDto }) {
  const finalIntegrator = primary.originRequest?.requesterOrg?.name;
  return (
    <td className="py-3">
      <div className="font-semibold text-[var(--color-text-primary)]">{primary.requesterOrg?.name ?? 'Integrador'}</div>
      {finalIntegrator && <div className="text-[11px] text-indigo-300">→ Integrador: {finalIntegrator}</div>}
      {primary.consumerAccount && <div className="text-[11px] text-[var(--color-text-secondary)]">Cliente: {primary.consumerAccount.name}</div>}
    </td>
  );
}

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

  const shipmentStatus = resolveDispatchShipmentStatus(primary);
  const invoices = [...new Set(group.requests.flatMap((req) => req.dispatchInvoiceNumbers ?? []))];
  const isMissingInvoice = primary.status === 'ATENDIDO' && invoices.length === 0;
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
          <span className={`inline-block rounded border px-2 py-0.5 text-[10px] font-bold ${STATUS_BADGE[shipmentStatus]}`}>{shipmentStatus}</span>
          <div className="text-[10px] text-indigo-300">{resolveM4Badge(primary)}</div>
        </td>
        <td className="py-3 text-right">
          <div className="inline-flex items-center gap-1.5">
            {canActInline && (
              <>
                <button type="button" disabled={Boolean(primary.isKit)} onClick={() => onFulfill(primary)} className="rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-40">Atender</button>
                <button type="button" onClick={() => onReject(primary)} className="rounded border border-red-400/50 px-2 py-1 text-[11px] font-semibold text-red-400 hover:bg-red-500/10">Recusar</button>
              </>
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
