'use client';

import { useActionState, useEffect, useState } from 'react';
import { resolveEquipmentRequestAction } from '@/modules/equipment/server/equipment-request-actions';
import { partitionEquipmentRequests } from '@/modules/equipment/domain/request-partition-rules';
import { initialRequestActionState, type EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import { ResolveRequestModal, type ResolveModalTarget } from '@/app/painel/distribuicao/components/ResolveRequestModal';
import { RequestTableRow } from '@/app/painel/distribuicao/components/RequestTableRow';
import { RequestHistorySection } from '@/app/painel/distribuicao/components/RequestHistorySection';
import type { StockInventoryItemDto } from '../types';
import { FulfillSuporteRequestModal } from './FulfillSuporteRequestModal';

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
  const { pending: pendingRequests, history: resolvedRequests } = partitionEquipmentRequests(requests);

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
        <span className="rounded bg-indigo-500/10 border border-indigo-500/30 px-2.5 py-1 text-xs font-bold text-indigo-400 self-start sm:self-auto">
          {pendingRequests.length} Pedido(s) Pendente(s)
        </span>
      </div>

      {state.message && (
        <div className={`mb-4 rounded p-3 text-xs font-semibold ${state.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>
          {state.message}
        </div>
      )}

      {pendingRequests.length === 0 ? (
        <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-6 text-center text-xs text-[var(--color-text-muted)]">
          Nenhuma solicitação pendente de análise no Suporte Central.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
              <tr>
                <th className="py-2 font-medium">Data</th>
                <th className="py-2 font-medium">Solicitante</th>
                <th className="py-2 font-medium">Produto</th>
                <th className="py-2 font-medium">Qtd</th>
                <th className="py-2 font-medium">Notas do Pedido</th>
                <th className="py-2 font-medium text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border-subtle)]">
              {pendingRequests.map((requestRecord) => {
                const matchingStockCount = inventory.filter(
                  (stockRecord) => stockRecord.status === 'EM_ESTOQUE' && stockRecord.product.id === requestRecord.product.id,
                ).length;
                return (
                  <RequestTableRow
                    key={requestRecord.id}
                    requestRecord={requestRecord}
                    matchingStockCount={matchingStockCount}
                    onFulfill={setFulfillTarget}
                    onSelect={setResolveTarget}
                  />
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <RequestHistorySection requests={resolvedRequests} />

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
        />
      )}
    </section>
  );
}
