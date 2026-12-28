'use client';

import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import { RequestCodeBadge } from '@/app/painel/components/RequestCodeBadge';
import { RequestStatusBadge } from './RequestStatusBadge';
import { Heading } from '@/design-system/typography/heading';

type HistoryProps = {
  readonly requests: readonly EquipmentRequestDto[];
  readonly title?: string;
  readonly emptyMessage?: string;
};

export function RequestHistorySection({
  requests,
  title = 'Histórico de Solicitações Resolvidas',
  emptyMessage = 'Nenhuma solicitação resolvida no histórico.',
}: HistoryProps) {
  return (
    <div className="mt-6 border-t border-[var(--color-border-subtle)] pt-5">
      <div className="mb-3 flex items-center justify-between">
        <Heading as="h3" variant="eyebrow" className="text-[var(--text-secondary)]">
          {title}
        </Heading>
        <span className="text-xs text-[var(--color-text-muted)]">{requests.length} registro(s)</span>
      </div>

      {requests.length === 0 ? (
        <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-4 text-center text-xs text-[var(--color-text-muted)]">
          {emptyMessage}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
              <tr>
                <th className="py-2 font-medium">ID do Pedido</th>
                <th className="py-2 font-medium">Data</th>
                <th className="py-2 font-medium">Solicitante</th>
                <th className="py-2 font-medium">Produto</th>
                <th className="py-2 font-medium">Qtd</th>
                <th className="py-2 font-medium text-right">Decisão / Registro</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border-subtle)]">
              {requests.map((requestRecord) => (
                <tr key={requestRecord.id} className="hover:bg-[var(--color-surface-subtle)]">
                  <td className="py-2.5">
                    <RequestCodeBadge
                      code={requestRecord.requestCode}
                      originCode={requestRecord.originRequest?.requestCode}
                      escalatedCode={requestRecord.escalatedRequests?.[0]?.requestCode}
                    />
                  </td>
                  <td className="py-2.5 text-[var(--color-text-secondary)]">
                    {new Date(requestRecord.createdAt).toLocaleDateString('pt-BR')}
                  </td>
                  <td className="py-2.5 font-semibold text-[var(--color-text-primary)]">
                    {requestRecord.requesterOrg?.name ?? 'Integrador'}
                    {requestRecord.isKit && requestRecord.consumerAccount && (
                      <span className="block text-xs font-normal text-[var(--status-info-text)]">
                        Cliente: <strong>{requestRecord.consumerAccount.name}</strong>
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 text-[var(--color-text-primary)]">
                    {requestRecord.product.code} — {requestRecord.product.name}
                  </td>
                  <td className="py-2.5 font-mono font-bold text-[var(--color-text-primary)]">
                    {requestRecord.quantity} un
                  </td>
                  <td className="py-2.5 text-right">
                    <RequestStatusBadge
                      status={requestRecord.status}
                      resolvedAt={requestRecord.resolvedAt}
                      responseNotes={requestRecord.responseNotes}
                    />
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
