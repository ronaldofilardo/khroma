'use client';

import type { EquipmentRequestDto } from '../types';
import { RequestCodeBadge } from '@/app/painel/components/RequestCodeBadge';
import { RequestStatusBadge } from '@/app/painel/distribuicao/components/RequestStatusBadge';
import { CancelRequestButton } from '@/app/painel/consumidores/components/account-card/cancel-request-button';

export function IntegratorRequestRow({ requestRecord }: { readonly requestRecord: EquipmentRequestDto }) {
  return (
    <tr className="hover:bg-[var(--color-surface-subtle)]">
      <td className="py-3">
        <RequestCodeBadge code={requestRecord.requestCode} />
      </td>
      <td className="py-3 text-[var(--color-text-secondary)]">
        {new Date(requestRecord.createdAt).toLocaleDateString('pt-BR')}
      </td>
      <td className="py-3 font-semibold text-[var(--color-text-primary)]">
        {requestRecord.product.code} — {requestRecord.product.name}
        {requestRecord.isKit && requestRecord.consumerAccount && (
          <span className="block text-[11px] font-normal text-indigo-400">
            👤 Atendimento: <strong>{requestRecord.consumerAccount.name}</strong>
          </span>
        )}
      </td>
      <td className="py-3">
        <span className="font-mono font-bold text-[var(--color-text-primary)]">
          {requestRecord.quantity} un
        </span>
        {requestRecord.isKit && (
          <span className="inline-block ml-1.5 rounded bg-indigo-500/20 text-indigo-300 px-1.5 py-0.5 text-[10px] font-bold">
            KIT (+{requestRecord.kitCamerasCount ?? 4} Câms)
          </span>
        )}
      </td>
      <td className="py-3 text-[var(--color-text-secondary)]">
        {requestRecord.targetOrg?.name ?? 'Suporte Central Khroma'}
      </td>
      <td className="py-3 text-right">
        <div className="inline-flex items-center gap-2 justify-end">
          <RequestStatusBadge
            status={requestRecord.status}
            resolvedAt={requestRecord.resolvedAt}
            responseNotes={requestRecord.responseNotes}
            customLabel={requestRecord.status === 'PENDENTE' ? 'Aguardando Atendimento' : undefined}
          />
          {requestRecord.status === 'PENDENTE' && <CancelRequestButton requestId={requestRecord.id} />}
        </div>
      </td>
    </tr>
  );
}
