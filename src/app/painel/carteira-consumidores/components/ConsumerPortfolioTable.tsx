'use client';

import { useState } from 'react';
import type { PortfolioConsumerDto } from '@/modules/hierarchy/server/gestor-portfolio-read';
import { ConsumerPortfolioRow } from './ConsumerPortfolioRow';

type TableProps = {
  readonly consumers: readonly PortfolioConsumerDto[];
  readonly integrators: readonly { readonly id: string; readonly name: string }[];
};

export function ConsumerPortfolioTable({ consumers, integrators }: TableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIntegratorId, setSelectedIntegratorId] = useState('');
  const [signalFilter, setSignalFilter] = useState('');

  const filteredConsumers = consumers.filter((consumer) => {
    const matchesSearch = consumer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      consumer.documentMasked.includes(searchTerm);
    const matchesIntegrator = !selectedIntegratorId || consumer.integratorId === selectedIntegratorId;
    const matchesSignal = !signalFilter || consumer.xeqmateSignal.status === signalFilter;
    return matchesSearch && matchesIntegrator && matchesSignal;
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          placeholder="Buscar por nome ou documento..."
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          className="rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3 py-2 text-xs text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--status-info-text)] flex-1"
        />
        <select
          value={selectedIntegratorId}
          onChange={(event) => setSelectedIntegratorId(event.target.value)}
          className="rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3 py-2 text-xs text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--status-info-text)]"
        >
          <option value="">Todos os integradores ({integrators.length})</option>
          {integrators.map((integ) => <option key={integ.id} value={integ.id}>{integ.name}</option>)}
        </select>
        <select
          value={signalFilter}
          onChange={(event) => setSignalFilter(event.target.value)}
          className="rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3 py-2 text-xs text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--status-info-text)]"
        >
          <option value="">Todos os sinais</option>
          <option value="ATIVO">Sinal Liberado</option>
          <option value="AGUARDANDO_SINAL">Aguardando Liberação</option>
          <option value="BLOQUEADO">Sinal Cortado</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-[var(--color-text-secondary)]">
            <tr>
              <th className="px-4 py-3 font-semibold">Cliente Final</th>
              <th className="px-4 py-3 font-semibold">Integrador</th>
              <th className="px-4 py-3 font-semibold text-center">Licenças Pagas</th>
              <th className="px-4 py-3 font-semibold">Equipamentos / Seriais</th>
              <th className="px-4 py-3 font-semibold">Sinal Operacional</th>
              <th className="px-4 py-3 font-semibold text-right">Pagamento</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border-subtle)]">
            {filteredConsumers.length === 0 ? (
              <tr><td colSpan={6} className="p-8 text-center text-xs text-[var(--color-text-muted)]">Nenhum cliente final encontrado com os filtros aplicados.</td></tr>
            ) : (
              filteredConsumers.map((consumer) => <ConsumerPortfolioRow key={consumer.id} consumer={consumer} />)
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
