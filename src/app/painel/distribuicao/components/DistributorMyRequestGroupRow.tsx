'use client';

import { useState } from 'react';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { EquipmentRequestGroup } from '@/modules/equipment/domain/request-grouping-rules';
import { DistributorMyRequestRow } from './DistributorMyRequestRow';
import { RequestStatusBadge } from './RequestStatusBadge';

export function DistributorMyRequestGroupRow({
  group,
}: {
  readonly group: EquipmentRequestGroup<EquipmentRequestDto>;
}) {
  const [expanded, setExpanded] = useState(false);
  const first = group.requests[0];
  if (!first) return null;
  if (group.requests.length === 1) {
    return <DistributorMyRequestRow requestRecord={first} />;
  }

  return (
    <>
      <tr className="hover:bg-[var(--color-surface-subtle)] bg-[var(--surface-subtle)]/40">
        <td className="py-3">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="rounded border border-[var(--status-info-border)] bg-[var(--status-info-surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--status-info-text)] hover:bg-[var(--status-info-surface)]"
          >
            {expanded ? '▾' : '▸'} {group.requests.length} pedidos
          </button>
        </td>
        <td className="py-3 text-[var(--color-text-secondary)]">
          {new Date(first.createdAt).toLocaleDateString('pt-BR')}
        </td>
        <td className="py-3 font-semibold text-[var(--color-text-primary)]">{group.title}</td>
        <td className="py-3 font-mono font-bold text-[var(--color-text-primary)]">{group.totalUnits} un</td>
        <td className="py-3 text-[var(--color-text-secondary)] text-[11px] max-w-xs truncate">
          {group.serialNumbers.length > 0 ? `S/N: ${group.serialNumbers.join(', ')}` : (first.notes ?? '—')}
        </td>
        <td className="py-3 text-right">
          <RequestStatusBadge
            status={first.status}
            customLabel={first.status === 'PENDENTE' ? 'Aguardando Suporte' : undefined}
          />
        </td>
      </tr>
      {expanded &&
        group.requests.map((req) => <DistributorMyRequestRow key={req.id} requestRecord={req} />)}
    </>
  );
}
