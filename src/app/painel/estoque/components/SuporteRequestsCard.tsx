'use client';

import { useActionState, useEffect, useState } from 'react';
import { resolveEquipmentRequestAction } from '@/modules/equipment/server/equipment-request-actions';
import { partitionEquipmentRequests } from '@/modules/equipment/domain/request-partition-rules';
import { matchesEquipmentRequestSearch } from '@/modules/equipment/domain/request-search-rules';
import { TableSearchInput } from '@/app/painel/components/TableSearchInput';
import { initialRequestActionState, type EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import { ResolveRequestModal, type ResolveModalTarget } from '@/app/painel/distribuicao/components/ResolveRequestModal';
import { RequestHistorySection } from '@/app/painel/distribuicao/components/RequestHistorySection';
import type { StockInventoryItemDto } from '../types';
import { FulfillSuporteRequestModal } from './FulfillSuporteRequestModal';
import { SuporteRequestsTable } from './SuporteRequestsTable';

export function SuporteRequestsCard({
  requests,
  inventory,
}: {
  readonly requests: readonly EquipmentRequestDto[];
  readonly inventory: readonly StockInventoryItemDto[];
}) {
  const [state, formAction, isPending] = useActionState(resolveEquipmentRequestAction, initialRequestActionState);
  const [resolveTarget, setResolveTarget] = useState<ResolveModalTarget | null>(null);
  const [fulfillTarget, setFulfillTarget] = useState<EquipmentRequestDto | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const { pending: pendingRequests, history: resolvedRequests } = partitionEquipmentRequests(requests);
  const filteredPending = pendingRequests.filter((req) => matchesEquipmentRequestSearch(req, searchQuery));
  const filteredResolved = resolvedRequests.filter((req) => matchesEquipmentRequestSearch(req, searchQuery));

  useEffect(() => {
    if (state.ok) setResolveTarget(null);
  }, [state]);

  return (
    <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 shadow-sm">
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-[var(--color-text-primary)]">
            4. Solicitações Diretas de Integradores e Gestores ao Suporte Central
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Pedidos de hardware pendentes de despacho físico pelo Suporte Central Khroma.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <TableSearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Buscar ID do Pedido, solicitante ou produto..."
            label="Buscar solicitações ao Suporte Central por ID do Pedido"
          />
          <span className="rounded bg-indigo-500/10 border border-indigo-500/30 px-2.5 py-1 text-xs font-bold text-indigo-400">
            {pendingRequests.length} Pedido(s) Pendente(s)
          </span>
        </div>
      </div>

      {state.message && state.ok && (
        <div className="mb-4 rounded p-3 text-xs font-semibold bg-emerald-50 text-emerald-800">
          {state.message}
        </div>
      )}

      <SuporteRequestsTable
        pendingRequests={filteredPending}
        inventory={inventory}
        onFulfill={setFulfillTarget}
        onSelect={setResolveTarget}
      />

      <RequestHistorySection requests={filteredResolved} />

      {fulfillTarget && (
        <FulfillSuporteRequestModal
          target={fulfillTarget}
          inventory={inventory}
          onClose={() => setFulfillTarget(null)}
        />
      )}

      {resolveTarget && (
        <ResolveRequestModal
          target={resolveTarget}
          onClose={() => setResolveTarget(null)}
          formAction={formAction}
          isPending={isPending}
          errorMessage={!state.ok ? state.message : null}
        />
      )}
    </section>
  );
}
