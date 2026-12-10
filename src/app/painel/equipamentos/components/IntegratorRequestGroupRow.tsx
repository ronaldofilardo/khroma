'use client';

import { useState } from 'react';
import type { IntegratorRequestGroup } from '../group-integrator-requests';
import { RequestStatusBadge } from '@/app/painel/distribuicao/components/RequestStatusBadge';
import { IntegratorRequestRow } from './IntegratorRequestRow';

export function IntegratorRequestGroupRow({ group }: { readonly group: IntegratorRequestGroup }) {
  const [expanded, setExpanded] = useState(false);
  const first = group.requests[0];
  if (!first) return null;
  if (group.requests.length === 1) {
    return <IntegratorRequestRow requestRecord={first} />;
  }

  return (
    <>
      <tr className="hover:bg-[var(--color-surface-subtle)] bg-[var(--surface-subtle)]/40">
        <td className="py-3">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="rounded border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-[11px] font-semibold text-indigo-300 hover:bg-indigo-500/20"
          >
            {expanded ? '▾' : '▸'} {group.requests.length} pedidos
          </button>
        </td>
        <td className="py-3 text-[var(--color-text-secondary)]">
          {new Date(first.createdAt).toLocaleDateString('pt-BR')}
        </td>
        <td className="py-3 font-semibold text-[var(--color-text-primary)]">
          {first.product.code} — {first.product.name}
          {first.consumerAccount && (
            <span className="block text-[11px] font-normal text-indigo-400">
              👤 Atendimento: <strong>{first.consumerAccount.name}</strong>
            </span>
          )}
        </td>
        <td className="py-3">
          <span className="font-mono font-bold text-[var(--color-text-primary)]">{group.totalQuantity} un</span>
        </td>
        <td className="py-3 text-[var(--color-text-secondary)]">
          {first.targetOrg?.name ?? 'Suporte Central Khroma'}
        </td>
        <td className="py-3 text-right">
          <RequestStatusBadge
            status={first.status}
            customLabel={first.status === 'PENDENTE' ? 'Aguardando Atendimento' : undefined}
          />
        </td>
      </tr>
      {expanded &&
        group.requests.map((req) => <IntegratorRequestRow key={req.id} requestRecord={req} />)}
    </>
  );
}
