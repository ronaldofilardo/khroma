'use client';

import { useState } from 'react';
import type { PortfolioConsumerDto } from '@/modules/hierarchy/server/gestor-portfolio-read';

function formatChargeBadge(chargeStatus: string | null) {
  if (!chargeStatus) {
    return <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">Sem cobrança</span>;
  }
  if (chargeStatus === 'PAGA') {
    return <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">Em dia</span>;
  }
  if (chargeStatus === 'VENCIDA') {
    return <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-800">Inadimplente</span>;
  }
  return <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">{chargeStatus}</span>;
}

export function IntegratorConsumersAccordion({
  consumers = [],
}: {
  readonly consumers?: readonly PortfolioConsumerDto[];
}) {
  const [isExpanded, setIsExpanded] = useState(false);

  if (consumers.length === 0) {
    return (
      <span className="text-[11px] text-[var(--color-text-muted)] italic">
        0 clientes atendidos
      </span>
    );
  }

  return (
    <div className="mt-2 w-full">
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        className="inline-flex items-center gap-1.5 rounded bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100 transition-colors"
      >
        <span>Clientes Atendidos ({consumers.length})</span>
        <span className="text-[10px]">{isExpanded ? '▲' : '▼'}</span>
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
                    <div className="text-[10px] text-[var(--color-text-muted)]">{consumer.documentMasked}</div>
                  </td>
                  <td className="px-3 py-2 text-center">
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                      {consumer.activeContractsCount} ativo(s)
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap gap-1 max-w-xs">
                      {consumer.equipmentSerials.length === 0 ? (
                        <span className="text-[10px] text-[var(--color-text-muted)]">—</span>
                      ) : (
                        consumer.equipmentSerials.map((serial) => (
                          <span key={serial} className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[9px] text-slate-700">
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
