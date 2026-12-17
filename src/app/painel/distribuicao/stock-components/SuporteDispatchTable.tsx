'use client';

import { useMemo } from 'react';
import { groupEquipmentRequests } from '@/modules/equipment/domain/request-grouping-rules';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import { SuporteDispatchRow } from './SuporteDispatchRow';

export function SuporteDispatchTable({
  requests,
  onFulfill,
  onReject,
}: {
  readonly requests: readonly EquipmentRequestDto[];
  readonly onFulfill: (req: EquipmentRequestDto) => void;
  readonly onReject: (req: EquipmentRequestDto) => void;
}) {
  const groups = useMemo(() => groupEquipmentRequests(requests), [requests]);

  if (groups.length === 0) {
    return (
      <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-6 text-center text-xs text-[var(--color-text-muted)]">
        Nenhuma solicitação de remessa encontrada para os filtros selecionados.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead className="border-b border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
          <tr>
            <th className="py-2 font-medium">Pedido</th>
            <th className="py-2 font-medium">Destino Final</th>
            <th className="py-2 font-medium">Produto & Qtd</th>
            <th className="py-2 font-medium">S/Ns</th>
            <th className="py-2 font-medium">NF Remessa</th>
            <th className="py-2 font-medium">Expedição & M4</th>
            <th className="py-2 font-medium text-right">Ações</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-border-subtle)]">
          {groups.map((group) => (
            <SuporteDispatchRow key={group.groupKey} group={group} onFulfill={onFulfill} onReject={onReject} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
