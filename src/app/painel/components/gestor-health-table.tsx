'use client';

import { useState } from 'react';
import { Heading } from '@/design-system/typography/heading';
import { EmptyState } from '@/design-system/feedback/empty-state';
import type { GestorIntegratorHealthDto } from '@/modules/billing/server/gestor-health-read-service';
import { GestorHealthTableRow } from './gestor-health-table-row';

type SortKey = 'semaphore' | 'name' | 'overdue' | 'adherence';
const SEMAPHORE_RANK = { VERMELHO: 0, AMARELO: 1, VERDE: 2 } as const;

function sortRows(rows: readonly GestorIntegratorHealthDto[], sortBy: SortKey) {
  return [...rows].sort((left, right) => {
    if (sortBy === 'name') return left.integratorName.localeCompare(right.integratorName, 'pt-BR');
    if (sortBy === 'overdue') return right.overdueTotalCount - left.overdueTotalCount;
    if (sortBy === 'adherence') return (left.adherence.ratePercent ?? 101) - (right.adherence.ratePercent ?? 101);
    return SEMAPHORE_RANK[left.semaphore] - SEMAPHORE_RANK[right.semaphore];
  });
}

export function GestorHealthTable({
  integrators,
  title = 'Saúde dos Integradores',
  initialOnlyAttention = false,
}: {
  readonly integrators: readonly GestorIntegratorHealthDto[];
  readonly title?: string;
  readonly initialOnlyAttention?: boolean;
}) {
  const [onlyAttention, setOnlyAttention] = useState(initialOnlyAttention);
  const [sortBy, setSortBy] = useState<SortKey>('semaphore');
  const filtered = onlyAttention ? integrators.filter((entry) => entry.semaphore !== 'VERDE') : integrators;
  const rows = sortRows(filtered, sortBy);

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Heading as="h2" variant="h3">
          {title} ({rows.length})
        </Heading>
        <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--text-secondary)]">
          <input type="checkbox" checked={onlyAttention} onChange={(event) => setOnlyAttention(event.target.checked)} />
          Só quem precisa de atenção
        </label>
      </div>
      {rows.length === 0 ? (
        <EmptyState
          title={onlyAttention ? 'Nenhum integrador em atenção' : 'Nenhum integrador encontrado'}
          description={onlyAttention ? 'Todos os integradores filtrados estão saudáveis.' : 'Não há integradores vinculados para o filtro selecionado.'}
        />
      ) : (
        <div className="overflow-x-auto rounded border border-[var(--border-subtle)]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] font-medium text-[var(--text-muted)]">
              <tr>
                <th className="p-3"><button type="button" onClick={() => setSortBy('semaphore')} className="hover:underline">Semáforo</button></th>
                <th className="p-3"><button type="button" onClick={() => setSortBy('name')} className="hover:underline">Integrador</button></th>
                <th className="p-3">Clientes</th>
                <th className="p-3">Conexão Asaas</th>
                <th className="p-3"><button type="button" onClick={() => setSortBy('adherence')} className="hover:underline">Adimplência mês</button></th>
                <th className="p-3"><button type="button" onClick={() => setSortBy('overdue')} className="hover:underline">Atrasos</button></th>
                <th className="p-3">Fechamento</th>
                <th className="p-3">Contestações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {rows.map((row) => (
                <GestorHealthTableRow key={row.integratorId} row={row} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
