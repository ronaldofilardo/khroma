'use client';

import { useState } from 'react';
import { StockStatusBadge } from './StockStatusBadge';
import { RequestCodeBadge } from '@/app/painel/components/RequestCodeBadge';
import { EquipmentTimelineButton } from '@/app/painel/components/EquipmentTimelineButton';
import type { StockInventoryItemDto } from '../types';

function resolveCurrentHolder(record: StockInventoryItemDto): string {
  if (record.currentConsumerAccount?.name) return `Cliente: ${record.currentConsumerAccount.name}`;
  if (record.assignedOrg?.name) return `Integrador: ${record.assignedOrg.name}`;
  if (record.distributorOrg?.name) return `Distribuidor: ${record.distributorOrg.name}`;
  return 'Estoque Central Khroma';
}

export function CentralInventoryRow({
  record,
  activeRequestCode,
  originRequestCode,
}: {
  readonly record: StockInventoryItemDto;
  readonly activeRequestCode: string | null;
  readonly originRequestCode: string | null;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      <tr className="hover:bg-[var(--color-surface-subtle)]">
        <td className="py-3 font-mono font-bold text-[var(--color-text-primary)]">
          {record.serialNumber}
          <div className="font-sans text-[11px] font-normal text-[var(--color-text-secondary)]">
            {record.product.code} — {record.product.name}
          </div>
        </td>
        <td className="py-3"><StockStatusBadge status={record.status} /></td>
        <td className="py-3 text-[var(--color-text-primary)]">{resolveCurrentHolder(record)}</td>
        <td className="py-3"><RequestCodeBadge code={activeRequestCode} originCode={originRequestCode} /></td>
        <td className="py-3 text-right">
          <div className="inline-flex items-center gap-2">
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              aria-expanded={expanded}
              className="rounded border border-[var(--color-border-subtle)] px-2 py-1 text-[11px] font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            >
              {expanded ? 'Ocultar' : 'Detalhes'}
            </button>
            <EquipmentTimelineButton serialNumber={record.serialNumber} />
          </div>
        </td>
      </tr>
      {expanded && (
        <tr className="bg-[var(--color-surface-subtle)]/50 text-[11px]">
          <td colSpan={5} className="px-3 py-2.5">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[var(--color-text-secondary)]">
              <div><strong className="text-[var(--color-text-primary)]">Lote:</strong> {record.batch?.code ?? '—'}{record.batch?.supplierInvoiceNumber ? ` · NF ${record.batch.supplierInvoiceNumber}` : ''}</div>
              <div><strong className="text-[var(--color-text-primary)]">Distribuidor:</strong> {record.distributorOrg?.name ?? '—'}</div>
              <div><strong className="text-[var(--color-text-primary)]">Integrador:</strong> {record.assignedOrg?.name ?? '—'}</div>
              <div><strong className="text-[var(--color-text-primary)]">Consumidor:</strong> {record.currentConsumerAccount?.name ?? '—'}</div>
              <div><strong className="text-[var(--color-text-primary)]">Comodato:</strong> {record.comodatoMonthsElapsed} / {record.comodatoMonthsTotal}m</div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
