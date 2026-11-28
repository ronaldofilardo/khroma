'use client';

import { useState } from 'react';
import type { PortfolioConsumerDto } from '@/modules/hierarchy/server/gestor-portfolio-read';

type TableProps = {
  readonly consumers: readonly PortfolioConsumerDto[];
  readonly integrators: readonly { readonly id: string; readonly name: string }[];
};

function formatStatusBadge(chargeStatus: string | null) {
  if (!chargeStatus) {
    return <span className="rounded bg-gray-100 px-2 py-0.5 text-[11px] text-gray-600">Sem cobrança</span>;
  }
  if (chargeStatus === 'PAGA') {
    return <span className="rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">Em dia</span>;
  }
  if (chargeStatus === 'VENCIDA') {
    return <span className="rounded bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-800">Inadimplente</span>;
  }
  return <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">{chargeStatus}</span>;
}

export function ConsumerPortfolioTable({ consumers, integrators }: TableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIntegratorId, setSelectedIntegratorId] = useState('');

  const filteredConsumers = consumers.filter((consumer) => {
    const matchesSearch = consumer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      consumer.documentMasked.includes(searchTerm);
    const matchesIntegrator = !selectedIntegratorId || consumer.integratorId === selectedIntegratorId;
    return matchesSearch && matchesIntegrator;
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          placeholder="Buscar por nome ou documento..."
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          className="rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3 py-2 text-xs text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-1 focus:ring-blue-500 flex-1"
        />
        <select
          value={selectedIntegratorId}
          onChange={(event) => setSelectedIntegratorId(event.target.value)}
          className="rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3 py-2 text-xs text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-blue-500"
        >
          <option value="">Todos os integradores ({integrators.length})</option>
          {integrators.map((integ) => (
            <option key={integ.id} value={integ.id}>{integ.name}</option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-[var(--color-text-secondary)]">
            <tr>
              <th className="px-4 py-3 font-semibold">Cliente Final</th>
              <th className="px-4 py-3 font-semibold">Integrador</th>
              <th className="px-4 py-3 font-semibold text-center">Contratos</th>
              <th className="px-4 py-3 font-semibold">Equipamentos / Seriais</th>
              <th className="px-4 py-3 font-semibold text-right">Situação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border-subtle)]">
            {filteredConsumers.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-xs text-[var(--color-text-muted)]">
                  Nenhum cliente final encontrado com os filtros aplicados.
                </td>
              </tr>
            ) : (
              filteredConsumers.map((consumer) => (
                <tr key={consumer.id} className="hover:bg-[var(--color-surface-subtle)]">
                  <td className="px-4 py-3 font-medium text-[var(--color-text-primary)]">
                    <div>{consumer.name}</div>
                    <div className="text-[10px] text-[var(--color-text-muted)]">{consumer.documentMasked}</div>
                  </td>
                  <td className="px-4 py-3 text-[var(--color-text-secondary)]">{consumer.integratorName}</td>
                  <td className="px-4 py-3 text-center">
                    <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                      {consumer.activeContractsCount} ativo(s)
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1 max-w-xs">
                      {consumer.equipmentSerials.length === 0 ? (
                        <span className="text-[10px] text-[var(--color-text-muted)]">Sem equipamento</span>
                      ) : (
                        consumer.equipmentSerials.map((serial) => (
                          <span key={serial} className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-700">
                            {serial}
                          </span>
                        ))
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">{formatStatusBadge(consumer.latestChargeStatus)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
