'use client';

import { useState } from 'react';
import { matchesEquipmentRequestSearch } from '@/modules/equipment/domain/request-search-rules';
import { TableSearchInput } from '@/app/painel/components/TableSearchInput';
import type { EquipmentRequestDto } from '../types';
import { groupIntegratorRequests } from '../group-integrator-requests';
import { IntegratorRequestGroupRow } from './IntegratorRequestGroupRow';

type CardProps = {
  readonly requests: readonly EquipmentRequestDto[];
  readonly routingInfo: { readonly destination: string; readonly targetName: string };
  readonly onOpenModal: () => void;
};

export function IntegratorRequestsCard({ requests, routingInfo, onOpenModal }: CardProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const filteredRequests = requests.filter((req) => matchesEquipmentRequestSearch(req, searchQuery));
  const groupedRequests = groupIntegratorRequests(filteredRequests);

  return (
    <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 shadow-sm">
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[var(--color-text-primary)]">
            4. Solicitações de Remessa & Pedidos de Equipamentos
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Peça novos equipamentos quando seu estoque estiver baixo. Destino atual: <strong>{routingInfo.targetName}</strong>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <TableSearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Buscar por ID do Pedido, modelo ou cliente..."
            label="Buscar solicitações por ID do Pedido"
          />
          <button
            type="button"
            onClick={onOpenModal}
            className="rounded bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors"
          >
            + Solicitar Equipamentos / Kit
          </button>
        </div>
      </div>

      {filteredRequests.length === 0 ? (
        <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-6 text-center text-xs text-[var(--color-text-muted)]">
          {requests.length === 0 ? 'Nenhuma solicitação de remessa realizada até o momento.' : 'Nenhuma solicitação encontrada para o filtro informado.'}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
              <tr>
                <th className="py-2 font-medium">ID do Pedido</th>
                <th className="py-2 font-medium">Data</th>
                <th className="py-2 font-medium">Modelo Solicitado</th>
                <th className="py-2 font-medium">Tipo / Quantidade</th>
                <th className="py-2 font-medium">Destinatário</th>
                <th className="py-2 font-medium text-right">Status do Pedido</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border-subtle)]">
              {groupedRequests.map((group) => (
                <IntegratorRequestGroupRow key={group.groupKey} group={group} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
