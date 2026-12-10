'use client';

import { useId } from 'react';
import type { IntegratorRequestGroup } from '../group-integrator-requests';
import { IntegratorRequestGroupRow } from './IntegratorRequestGroupRow';

type SectionProps = {
  readonly title: string;
  readonly count: number;
  readonly groups: readonly IntegratorRequestGroup[];
  readonly isExpanded: boolean;
  readonly onToggleExpand: () => void;
  readonly highlightedRequestCode: string | null;
  readonly defaultTargetName: string;
  readonly onNavigateToStock: (code: string) => void;
};

export function IntegratorRequestSection({
  title,
  count,
  groups,
  isExpanded,
  onToggleExpand,
  highlightedRequestCode,
  defaultTargetName,
  onNavigateToStock,
}: SectionProps) {
  const panelId = useId();

  return (
    <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--surface-card)]">
      <button
        type="button"
        aria-expanded={isExpanded}
        aria-controls={panelId}
        onClick={onToggleExpand}
        className="flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left text-xs font-bold text-[var(--color-text-primary)] hover:bg-[var(--color-surface-subtle)]"
      >
        <span>
          {isExpanded ? '▾' : '▸'} {title}
        </span>
        <span className="rounded-full bg-[var(--color-surface-subtle)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-text-secondary)]">
          {count}
        </span>
      </button>

      <div id={panelId} hidden={!isExpanded} className="overflow-x-auto border-t border-[var(--color-border-subtle)] px-4 pb-3">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
            <tr>
              <th className="py-2 font-medium">Pedido / Data</th>
              <th className="py-2 font-medium">Modelo & Cliente</th>
              <th className="py-2 font-medium">Progresso & Estoque</th>
              <th className="py-2 font-medium text-right">Status</th>
              <th className="py-2 font-medium text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border-subtle)]">
            {groups.map((group) => (
              <IntegratorRequestGroupRow
                key={group.groupKey}
                group={group}
                highlightedRequestCode={highlightedRequestCode}
                defaultTargetName={defaultTargetName}
                onNavigateToStock={onNavigateToStock}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
