import type { EquipmentRequestDto } from '../types';

type CardProps = {
  readonly requests: readonly EquipmentRequestDto[];
  readonly routingInfo: { readonly destination: string; readonly targetName: string };
  readonly onOpenModal: () => void;
};

export function IntegratorRequestsCard({ requests, routingInfo, onOpenModal }: CardProps) {
  return (
    <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 shadow-sm">
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[var(--color-text-primary)]">
            4. Solicitações de Remessa & Pedidos de Equipamentos
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Peça novos totens quando seu estoque estiver baixo. Destino atual: <strong>{routingInfo.targetName}</strong>.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenModal}
          className="rounded bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors self-start sm:self-auto"
        >
          + Solicitar Equipamentos / Combo
        </button>
      </div>

      {requests.length === 0 ? (
        <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-6 text-center text-xs text-[var(--color-text-muted)]">
          Nenhuma solicitação de remessa realizada até o momento.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
              <tr>
                <th className="py-2 font-medium">Data</th>
                <th className="py-2 font-medium">Modelo Solicitado</th>
                <th className="py-2 font-medium">Tipo / Quantidade</th>
                <th className="py-2 font-medium">Destinatário</th>
                <th className="py-2 font-medium text-right">Status do Pedido</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border-subtle)]">
              {requests.map((requestRecord) => (
                <tr key={requestRecord.id} className="hover:bg-[var(--color-surface-subtle)]">
                  <td className="py-3 text-[var(--color-text-secondary)]">
                    {new Date(requestRecord.createdAt).toLocaleDateString('pt-BR')}
                  </td>
                  <td className="py-3 font-semibold text-[var(--color-text-primary)]">
                    {requestRecord.product.code} — {requestRecord.product.name}
                    {requestRecord.isCombo && requestRecord.consumerAccount && (
                      <span className="block text-[11px] font-normal text-indigo-400">
                        👤 Atendimento: <strong>{requestRecord.consumerAccount.name}</strong>
                      </span>
                    )}
                  </td>
                  <td className="py-3">
                    <span className="font-mono font-bold text-[var(--color-text-primary)]">
                      {requestRecord.quantity} totem(s)
                    </span>
                    {requestRecord.isCombo && (
                      <span className="inline-block ml-1.5 rounded bg-indigo-500/20 text-indigo-300 px-1.5 py-0.5 text-[10px] font-bold">
                        COMBO (+{requestRecord.comboCamerasCount ?? 4} Câms)
                      </span>
                    )}
                  </td>
                  <td className="py-3 text-[var(--color-text-secondary)]">
                    {requestRecord.targetOrg?.name ?? 'Suporte Central Khroma'}
                  </td>
                  <td className="py-3 text-right">
                    {requestRecord.status === 'PENDENTE' && (
                      <span className="rounded bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 font-bold text-amber-500">
                        Aguardando Atendimento
                      </span>
                    )}
                    {requestRecord.status === 'ATENDIDO' && (
                      <span className="rounded bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 font-bold text-emerald-400">
                        Atendido / Despachado
                      </span>
                    )}
                    {requestRecord.status === 'RECUSADO' && (
                      <span className="rounded bg-red-500/10 border border-red-500/30 px-2 py-0.5 font-bold text-red-400">
                        Não Atendido
                      </span>
                    )}
                    {requestRecord.responseNotes && (
                      <span className="block mt-1 text-[11px] text-[var(--color-text-secondary)] italic">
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
