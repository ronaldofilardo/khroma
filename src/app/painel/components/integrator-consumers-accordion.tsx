'use client';

import { useState } from 'react';
import type { PortfolioConsumerDto } from '@/modules/hierarchy/server/gestor-portfolio-read';

function formatChargeBadge(chargeStatus: string | null) {
  if (!chargeStatus) {
    return <span className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[11px] text-[var(--color-text-secondary)]">Sem cobrança</span>;
  }
  if (chargeStatus === 'PAGA') {
    return <span className="rounded bg-[var(--status-active-surface)] px-1.5 py-0.5 text-[11px] font-bold text-[var(--status-active-text)]">Em dia</span>;
  }
  if (chargeStatus === 'VENCIDA') {
    return <span className="rounded bg-[var(--status-danger-surface)] px-1.5 py-0.5 text-[11px] font-bold text-[var(--status-danger-text)]">Inadimplente</span>;
  }
  return <span className="rounded bg-[var(--status-pending-surface)] px-1.5 py-0.5 text-[11px] font-bold text-[var(--status-pending-text)]">{chargeStatus}</span>;
}

export function IntegratorConsumersAccordion({
  consumers = [],
  totalCount,
}: {
  readonly consumers?: readonly PortfolioConsumerDto[];
  readonly totalCount?: number;
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const realTotal = totalCount ?? consumers.length;

  if (realTotal === 0) {
    return (
      <span className="text-[11px] text-[var(--color-text-muted)] italic">
        0 clientes atendidos
      </span>
    );
  }

  if (consumers.length === 0) {
    return (
      <span className="text-[11px] text-[var(--color-text-secondary)]">
        {realTotal} cliente{realTotal === 1 ? '' : 's'} atendido{realTotal === 1 ? '' : 's'} (em outra página)
      </span>
    );
  }

  const label =
    realTotal > consumers.length
      ? `Clientes Atendidos (${consumers.length} nesta página de ${realTotal})`
      : `Clientes Atendidos (${realTotal})`;

  return (
    <div className="mt-2 w-full">
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        className="inline-flex items-center gap-1.5 rounded bg-[var(--status-info-surface)] px-2 py-1 text-xs font-semibold text-[var(--status-info-text)] hover:bg-[var(--status-info-surface)] transition-colors"
      >
        <span>{label}</span>
        <svg className={`h-3 w-3 transition-transform ${isExpanded ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
      </button>

      {isExpanded && (
        <div className="mt-2 overflow-x-auto rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-[var(--color-text-secondary)]">
              <tr>
                <th className="px-3 py-2 font-semibold">Cliente Final</th>
                <th className="px-3 py-2 font-semibold text-center">Contratos</th>
                <th className="px-3 py-2 font-semibold">Equipamentos / Seriais</th>
                <th className="px-3 py-2 font-semibold text-right">Situação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border-subtle)]">
              {consumers.map((consumer) => (
                <tr key={consumer.id} className="hover:bg-[var(--color-surface-subtle)]">
                  <td className="px-3 py-2">
                    <div className="font-medium text-[var(--color-text-primary)]">{consumer.name}</div>
                    <div className="text-[11px] text-[var(--color-text-muted)]">{consumer.documentMasked}</div>
                  </td>
                  <td className="px-3 py-2 text-center">
                    <span className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--color-text-primary)]">
                      {consumer.activeContractsCount} ativo(s)
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap gap-1 max-w-xs">
                      {consumer.equipmentSerials.length === 0 ? (
                        <span className="text-[11px] text-[var(--color-text-muted)]">—</span>
                      ) : (
                        consumer.equipmentSerials.map((serial) => (
                          <span key={serial} className="rounded bg-[var(--surface-subtle)] px-1 py-0.5 font-mono text-[11px] text-[var(--color-text-primary)]">
                            {serial}
                          </span>
                        ))
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-2 text-right">
                    {formatChargeBadge(consumer.latestChargeStatus)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
