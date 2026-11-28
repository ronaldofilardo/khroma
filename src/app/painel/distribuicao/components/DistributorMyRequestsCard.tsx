'use client';

import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';

type CardProps = {
  readonly myRequests: readonly EquipmentRequestDto[];
  readonly onOpenNewRequest: () => void;
};

export function DistributorMyRequestsCard({ myRequests, onOpenNewRequest }: CardProps) {
  const pendingCount = myRequests.filter((req) => req.status === 'PENDENTE').length;

  return (
    <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 shadow-sm">
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-[var(--color-text-primary)]">
              5. Minhas Solicitações de Remessa ao Suporte Central Khroma
            </h2>
            {pendingCount > 0 && (
              <span className="rounded bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 text-[11px] font-bold text-amber-400">
                {pendingCount} Pendente(s)
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Pedidos de hardware enviados por você à fábrica/suporte central para compor ou repor seu estoque regional.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenNewRequest}
          className="rounded bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors self-start sm:self-auto shrink-0"
        >
          + Solicitar Remessa ao Suporte
        </button>
      </div>

      {myRequests.length === 0 ? (
        <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-6 text-center text-xs text-[var(--color-text-muted)]">
          Nenhuma solicitação de remessa enviada ao Suporte Central até o momento.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
              <tr>
                <th className="py-2 font-medium">Data</th>
                <th className="py-2 font-medium">Modelo Solicitado</th>
                <th className="py-2 font-medium">Quantidade</th>
                <th className="py-2 font-medium">Observações</th>
                <th className="py-2 font-medium text-right">Status / Retorno</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border-subtle)]">
              {myRequests.map((requestRecord) => (
                <tr key={requestRecord.id} className="hover:bg-[var(--color-surface-subtle)]">
                  <td className="py-3 text-[var(--color-text-secondary)]">
                    {new Date(requestRecord.createdAt).toLocaleDateString('pt-BR')}
                  </td>
                  <td className="py-3 font-semibold text-[var(--color-text-primary)]">
                    {requestRecord.product.code} — {requestRecord.product.name}
                  </td>
                  <td className="py-3 font-mono font-bold text-[var(--color-text-primary)]">
                    {requestRecord.quantity} totem(s)
                  </td>
                  <td className="py-3 text-[var(--color-text-secondary)] text-[11px] max-w-xs truncate">
                    {requestRecord.notes ?? '—'}
                  </td>
                  <td className="py-3 text-right">
                    <span className={`inline-block rounded px-2 py-0.5 text-[10px] font-bold ${
                      requestRecord.status === 'PENDENTE'
                        ? 'bg-amber-100 text-amber-800'
                        : requestRecord.status === 'ATENDIDO'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-red-100 text-red-800'
                    }`}>
                      {requestRecord.status === 'PENDENTE' ? 'Aguardando Suporte' : requestRecord.status}
                    </span>
                    {requestRecord.responseNotes && (
                      <span className="block mt-0.5 text-[10px] text-[var(--color-text-secondary)] italic">
                        {requestRecord.responseNotes}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
