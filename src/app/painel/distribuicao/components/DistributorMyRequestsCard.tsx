'use client';

import { useState } from 'react';
import { matchesEquipmentRequestSearch } from '@/modules/equipment/domain/request-search-rules';
import { TableSearchInput } from '@/app/painel/components/TableSearchInput';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import { groupEquipmentRequests } from '@/modules/equipment/domain/request-grouping-rules';
import { DistributorMyRequestGroupRow } from './DistributorMyRequestGroupRow';

type CardProps = {
  readonly myRequests: readonly EquipmentRequestDto[];
  readonly canRequestSuporte?: boolean;
  readonly onOpenNewRequest: () => void;
};

export function DistributorMyRequestsCard({ myRequests, canRequestSuporte = true, onOpenNewRequest }: CardProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const pendingCount = myRequests.filter((req) => req.status === 'PENDENTE').length;
  const filteredRequests = myRequests.filter((req) => matchesEquipmentRequestSearch(req, searchQuery));
  const groupedRequests = groupEquipmentRequests(filteredRequests);

  return (
    <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 shadow-sm">
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-[var(--color-text-primary)]">
              5. Minhas Solicitações de Remessa ao Suporte Central Khroma
            </h2>
            {pendingCount > 0 && (
              <span className="rounded bg-[var(--status-pending-surface)] border border-[var(--status-pending-border)] px-2 py-0.5 text-[11px] font-bold text-[var(--status-pending-text)]">
                {pendingCount} Pendente(s)
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Pedidos de hardware enviados por você à fábrica/suporte central para compor ou repor seu estoque regional.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <TableSearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Buscar por ID do Pedido ou modelo..."
            label="Buscar minhas solicitações por ID do Pedido"
          />
          {canRequestSuporte && (
            <button
              type="button"
              onClick={onOpenNewRequest}
              className="rounded bg-[var(--accent-brand)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)] transition-colors shrink-0"
            >
              + Solicitar Remessa ao Suporte
            </button>
          )}
        </div>
      </div>

      {filteredRequests.length === 0 ? (
        <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-6 text-center text-xs text-[var(--color-text-muted)]">
          {myRequests.length === 0 ? 'Nenhuma solicitação de remessa enviada ao Suporte Central até o momento.' : 'Nenhuma solicitação encontrada para o filtro informado.'}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
              <tr>
                <th className="py-2 font-medium">ID do Pedido</th>
                <th className="py-2 font-medium">Data</th>
                <th className="py-2 font-medium">Modelo Solicitado</th>
                <th className="py-2 font-medium">Quantidade</th>
                <th className="py-2 font-medium">Observações</th>
                <th className="py-2 font-medium text-right">Status / Retorno</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border-subtle)]">
              {groupedRequests.map((group) => (
                <DistributorMyRequestGroupRow key={group.groupKey} group={group} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
