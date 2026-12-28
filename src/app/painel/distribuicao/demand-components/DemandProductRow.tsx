'use client';

import { useState } from 'react';
import type { DemandConsolidatedRowDto } from '@/modules/equipment/server/demand-consolidation-types';

type Props = {
  readonly row: DemandConsolidatedRowDto;
};

export function DemandProductRow({ row }: Props) {
  const [expanded, setExpanded] = useState(false);
  const shortageClass = row.shortageQuantity > 0
    ? 'font-bold text-[var(--status-danger-text)]'
    : 'text-[var(--color-text-secondary)]';

  return (
    <>
      <tr className="border-b border-[var(--color-border-subtle)] text-xs">
        <td className="px-3 py-2.5">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="flex items-center gap-2 text-left font-semibold text-[var(--color-text-primary)] hover:underline"
          >
            <svg className={`h-3 w-3 shrink-0 text-[var(--color-text-muted)] transition-transform ${expanded ? 'rotate-90' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
            <span>{row.productCode} — {row.productName}</span>
          </button>
          <div className="pl-4 text-[11px] text-[var(--color-text-muted)]">
            {row.supplierName ?? 'Sem fornecedor vinculado'}
          </div>
        </td>
        <td className="px-3 py-2.5 text-right tabular-nums">{row.demandQuantity}</td>
        <td className="px-3 py-2.5 text-right tabular-nums text-[var(--status-active-text)] font-semibold">{row.reservedQuantity}</td>
        <td className="px-3 py-2.5 text-right tabular-nums">{row.availableQuantity}</td>
        <td className="px-3 py-2.5 text-right tabular-nums">{row.incomingQuantity}</td>
        <td className={`px-3 py-2.5 text-right tabular-nums ${shortageClass}`}>{row.shortageQuantity}</td>
        <td className="px-3 py-2.5 text-right tabular-nums text-[var(--color-text-muted)]">
          {row.managerForecastQuantity}
        </td>
      </tr>
      {expanded && (
        <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)]">
          <td colSpan={7} className="px-6 py-3">
            {row.traces.length === 0 ? (
              <p className="text-[11px] text-[var(--color-text-muted)]">
                Nenhum pedido pendente no Suporte Central para este produto.
              </p>
            ) : (
              <div className="flex flex-col gap-1.5">
                <p className="text-[11px] font-semibold text-[var(--color-text-secondary)]">
                  Rastreio de demanda (Gestor → Integrador → Cliente → Pedido → Data)
                </p>
                {row.traces.map((trace) => (
                  <div
                    key={trace.requestId}
                    className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3 py-1.5 text-[11px]"
                  >
                    <span className="text-[var(--color-text-primary)]">
                      <strong>{trace.managerName}</strong>
                      {trace.integratorName ? ` → ${trace.integratorName}` : ''}
                      {trace.consumerName ? ` → ${trace.consumerName}` : ''}
                      {` → ${trace.requestCode}`}
                      {trace.originRequestCode ? ` (origem ${trace.originRequestCode})` : ''}
                    </span>
                    <span className="tabular-nums text-[var(--color-text-secondary)]">
                      Pendente: {trace.pendingQuantity} · Alocado: {trace.allocatedQuantity} ·{' '}
                      {new Date(trace.createdAtIso).toLocaleDateString('pt-BR')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </td>
        </tr>
      )}
    </>
  );
}
