'use client';

import { useState } from 'react';
import { EquipmentTimelineButton } from '@/app/painel/components/EquipmentTimelineButton';
import { RequestCodeBadge } from '@/app/painel/components/RequestCodeBadge';
import type { IntegratorStockEntry, IntegratorStockGroup } from '../group-integrator-stock';

function RequestLinkCell({
  code,
  onNavigateToRequest,
}: {
  readonly code: string | null;
  readonly onNavigateToRequest?: (requestCode: string) => void;
}) {
  return (
    <div className="inline-flex flex-wrap items-center gap-1.5">
      <RequestCodeBadge code={code} />
      {code && onNavigateToRequest && (
        <button
          type="button"
          onClick={() => onNavigateToRequest(code)}
          aria-label={`Abrir pedido ${code}`}
          className="rounded border border-[var(--status-info-border)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--status-info-text)] hover:bg-[var(--status-info-surface)]"
        >
          Ver pedido ↗
        </button>
      )}
    </div>
  );
}

function StockUnitRow({
  entry,
  onNavigateToRequest,
}: {
  readonly entry: IntegratorStockEntry;
  readonly onNavigateToRequest?: (code: string) => void;
}) {
  const { equipment, activeRequestCode } = entry;
  return (
    <tr className="hover:bg-[var(--color-surface-subtle)]">
      <td className="py-3 font-mono font-bold text-[var(--color-text-primary)]">{equipment.serialNumber}</td>
      <td className="py-3 font-semibold text-[var(--color-text-primary)]">
        {equipment.product.code} — {equipment.product.name}
      </td>
      <td className="py-3"><RequestLinkCell code={activeRequestCode} onNavigateToRequest={onNavigateToRequest} /></td>
      <td className="py-3 font-mono text-[var(--color-text-secondary)]">{equipment.batch?.code ?? 'Sem Lote'}</td>
      <td className="py-3 text-[var(--color-text-secondary)]">{equipment.distributorOrg?.name ?? '—'}</td>
      <td className="py-3 text-right">
        <span className="rounded bg-[var(--status-active-surface)] border border-[var(--status-active-border)] px-2 py-0.5 text-[11px] font-bold text-[var(--status-active-text)]">
          Disponível p/ Instalar
        </span>
      </td>
      <td className="py-3 text-right"><EquipmentTimelineButton serialNumber={equipment.serialNumber} /></td>
    </tr>
  );
}

export function IntegratorStockGroupRow({
  group, onNavigateToRequest,
}: {
  readonly group: IntegratorStockGroup;
  readonly onNavigateToRequest?: (code: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  if (group.entries.length === 1 && group.entries[0]) {
    return <StockUnitRow entry={group.entries[0]} onNavigateToRequest={onNavigateToRequest} />;
  }
  const allCodes = new Set(group.entries.map((entry) => entry.activeRequestCode ?? null));
  const sharedCode = allCodes.size === 1 ? (group.entries[0]?.activeRequestCode ?? null) : null;

  return (
    <>
      <tr className="hover:bg-[var(--color-surface-subtle)] bg-[var(--surface-subtle)]/40">
        <td className="py-3">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="rounded border border-[var(--status-active-border)] bg-[var(--status-active-surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--status-active-text)] hover:bg-[var(--status-active-surface)]"
          >
            {expanded ? '▾' : '▸'} {group.totalCount} S/Ns
          </button>
        </td>
        <td className="py-3 font-semibold text-[var(--color-text-primary)]">{group.productCode} — {group.productName}</td>
        <td className="py-3 text-[var(--color-text-secondary)]">
          {sharedCode ? <RequestLinkCell code={sharedCode} onNavigateToRequest={onNavigateToRequest} /> : 'Múltiplos'}
        </td>
        <td className="py-3 text-[var(--color-text-secondary)]">—</td>
        <td className="py-3 text-[var(--color-text-secondary)]">—</td>
        <td className="py-3 text-right">
          <span className="rounded bg-[var(--status-active-surface)] border border-[var(--status-active-border)] px-2 py-0.5 text-[11px] font-bold text-[var(--status-active-text)]">
            {group.totalCount} un. Disponível(is)
          </span>
        </td>
        <td className="py-3 text-right text-[11px] text-[var(--color-text-muted)]">Expandir p/ histórico</td>
      </tr>
      {expanded && group.entries.map((entry) => (
        <StockUnitRow key={entry.equipment.id} entry={entry} onNavigateToRequest={onNavigateToRequest} />
      ))}
    </>
  );
}
