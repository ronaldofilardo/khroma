'use client';

import { useState } from 'react';
import { EquipmentTimelineButton } from '@/app/painel/components/EquipmentTimelineButton';
import { RequestCodeBadge } from '@/app/painel/components/RequestCodeBadge';
import type { IntegratorStockEntry, IntegratorStockGroup } from '../group-integrator-stock';

function StockUnitRow({ entry }: { readonly entry: IntegratorStockEntry }) {
  const { equipment, activeRequestCode } = entry;
  return (
    <tr className="hover:bg-[var(--color-surface-subtle)]">
      <td className="py-3 font-mono font-bold text-[var(--color-text-primary)]">{equipment.serialNumber}</td>
      <td className="py-3 font-semibold text-[var(--color-text-primary)]">
        {equipment.product.code} — {equipment.product.name}
      </td>
      <td className="py-3"><RequestCodeBadge code={activeRequestCode} /></td>
      <td className="py-3 font-mono text-[var(--color-text-secondary)]">{equipment.batch?.code ?? 'Sem Lote'}</td>
      <td className="py-3 text-[var(--color-text-secondary)]">{equipment.distributorOrg?.name ?? '—'}</td>
      <td className="py-3 text-right">
        <span className="rounded bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 text-[11px] font-bold text-emerald-400">
          Disponível p/ Instalar
        </span>
      </td>
      <td className="py-3 text-right"><EquipmentTimelineButton serialNumber={equipment.serialNumber} /></td>
    </tr>
  );
}

export function IntegratorStockGroupRow({ group }: { readonly group: IntegratorStockGroup }) {
  const [expanded, setExpanded] = useState(false);
  if (group.entries.length === 1 && group.entries[0]) {
    return <StockUnitRow entry={group.entries[0]} />;
  }

  return (
    <>
      <tr className="hover:bg-[var(--color-surface-subtle)] bg-[var(--surface-subtle)]/40">
        <td className="py-3">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-400 hover:bg-emerald-500/20"
          >
            {expanded ? '▾' : '▸'} {group.totalCount} S/Ns
          </button>
        </td>
        <td className="py-3 font-semibold text-[var(--color-text-primary)]">
          {group.productCode} — {group.productName}
        </td>
        <td className="py-3 text-[var(--color-text-secondary)]">Múltiplos</td>
        <td className="py-3 text-[var(--color-text-secondary)]">—</td>
        <td className="py-3 text-[var(--color-text-secondary)]">—</td>
        <td className="py-3 text-right">
          <span className="rounded bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 text-[11px] font-bold text-emerald-400">
            {group.totalCount} un. Disponível(is)
          </span>
        </td>
        <td className="py-3 text-right text-[11px] text-[var(--color-text-muted)]">Expandir p/ histórico</td>
      </tr>
      {expanded && group.entries.map((entry) => <StockUnitRow key={entry.equipment.id} entry={entry} />)}
    </>
  );
}
