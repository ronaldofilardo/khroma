'use client';

import { useEffect, useState } from 'react';
import type { IntegratorRequestGroup } from '../group-integrator-requests';
import { RequestStatusBadge } from '@/app/painel/distribuicao/components/RequestStatusBadge';
import { IntegratorRequestRow } from './IntegratorRequestRow';
import { RequestFulfillmentCell } from './RequestFulfillmentCell';

type GroupRowProps = {
  readonly group: IntegratorRequestGroup;
  readonly highlightedRequestCode: string | null;
  readonly defaultTargetName: string;
  readonly onNavigateToStock: (code: string) => void;
};

export function IntegratorRequestGroupRow({
  group,
  highlightedRequestCode,
  defaultTargetName,
  onNavigateToStock,
}: GroupRowProps) {
  const hasHighlighted = Boolean(
    highlightedRequestCode && group.requests.some((req) => req.requestCode === highlightedRequestCode),
  );
  const [expanded, setExpanded] = useState(hasHighlighted);

  useEffect(() => {
    if (hasHighlighted) setExpanded(true);
  }, [hasHighlighted]);

  const first = group.requests[0];
  if (!first) return null;
  if (group.requests.length === 1) {
    return (
      <IntegratorRequestRow
        requestRecord={first}
        isHighlighted={first.requestCode === highlightedRequestCode}
        defaultTargetName={defaultTargetName}
        onNavigateToStock={onNavigateToStock}
      />
    );
  }

  return (
    <>
      <tr className="bg-[var(--surface-subtle)]/40 hover:bg-[var(--color-surface-subtle)]">
        <td className="py-3">
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((prev) => !prev)}
            className="rounded border border-[var(--status-info-border)] bg-[var(--status-info-surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--status-info-text)] hover:bg-[var(--status-info-surface)]"
          >
            {expanded ? '▾' : '▸'} {group.requests.length} pedidos
          </button>
          <span className="mt-1 block text-[11px] text-[var(--color-text-secondary)]">
            {new Date(first.createdAt).toLocaleDateString('pt-BR')}
          </span>
        </td>
        <td className="py-3 font-semibold text-[var(--color-text-primary)]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span>{first.product.code} — {first.product.name}</span>
            {first.isKit && (
              <span className="rounded bg-[var(--status-info-surface)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--status-info-text)]">
                KIT
              </span>
            )}
          </div>
          {first.consumerAccount ? (
            <span className="block text-[11px] font-normal text-[var(--status-info-text)]">
              👤 Atendimento: <strong>{first.consumerAccount.name}</strong>
            </span>
          ) : (
            <span className="block text-[11px] font-normal text-[var(--color-text-muted)]">Estoque próprio</span>
          )}
        </td>
        <td className="py-3">
          <RequestFulfillmentCell summary={group.receiptSummary} />
        </td>
        <td className="py-3 text-right">
          <RequestStatusBadge
            status={first.status}
            customLabel={first.status === 'PENDENTE' ? 'Aguardando Atendimento' : undefined}
          />
        </td>
        <td className="py-3 text-right text-[11px] text-[var(--color-text-muted)]">Expandir p/ ações</td>
      </tr>
      {expanded &&
        group.requests.map((req) => (
          <IntegratorRequestRow
            key={req.id}
            requestRecord={req}
            isChild={true}
            isHighlighted={req.requestCode === highlightedRequestCode}
            defaultTargetName={defaultTargetName}
            onNavigateToStock={onNavigateToStock}
          />
        ))}
    </>
  );
}
