'use client';

import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import { RequestCodeBadge } from '@/app/painel/components/RequestCodeBadge';
import { RequestStatusBadge } from './RequestStatusBadge';

export function DistributorMyRequestRow({ requestRecord }: { readonly requestRecord: EquipmentRequestDto }) {
  return (
    <tr className="hover:bg-[var(--color-surface-subtle)]">
      <td className="py-3">
        <RequestCodeBadge
          code={requestRecord.requestCode}
          originCode={requestRecord.originRequest?.requestCode}
        />
      </td>
      <td className="py-3 text-[var(--color-text-secondary)]">
        {new Date(requestRecord.createdAt).toLocaleDateString('pt-BR')}
      </td>
      <td className="py-3 font-semibold text-[var(--color-text-primary)]">
        {requestRecord.product.code} — {requestRecord.product.name}
      </td>
      <td className="py-3 font-mono font-bold text-[var(--color-text-primary)]">
        {requestRecord.quantity} un
      </td>
      <td className="py-3 text-[var(--color-text-secondary)] text-[11px] max-w-xs truncate">
        {requestRecord.notes ?? '—'}
      </td>
      <td className="py-3 text-right">
        <RequestStatusBadge
          status={requestRecord.status}
          resolvedAt={requestRecord.resolvedAt}
          responseNotes={requestRecord.responseNotes}
          customLabel={requestRecord.status === 'PENDENTE' ? 'Aguardando Suporte' : undefined}
        />
      </td>
    </tr>
  );
}
