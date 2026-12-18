'use client';

import {
  matchesIntegratorStatusFilter,
  resolveIntegratorOperationalStatus,
  type IntegratorStatusFilter,
} from '@/modules/hierarchy/domain/integrator-status-rules';
import type { IntegratorItem } from './integrator-fields';

const BASE_PILLS: readonly { readonly key: IntegratorStatusFilter; readonly label: string }[] = [
  { key: 'ALL', label: 'Todos' },
  { key: 'ACTIVE', label: 'Ativos' },
  { key: 'SUSPENDED', label: 'Suspensos' },
  { key: 'DEPARTED', label: 'Afastados' },
  { key: 'BLOCKED', label: 'Bloqueados' },
  { key: 'NO_SETTLEMENT_DAY', label: 'Sem dia de acerto' },
];

export function IntegratorStatusPills({
  integrators,
  activeFilter,
  isSupport,
  onSelect,
}: {
  readonly integrators: readonly IntegratorItem[];
  readonly activeFilter: IntegratorStatusFilter;
  readonly isSupport: boolean;
  readonly onSelect: (filter: IntegratorStatusFilter) => void;
}) {
  const summaries = integrators.map((integ) => resolveIntegratorOperationalStatus(integ));
  const pills = isSupport
    ? [...BASE_PILLS, { key: 'IN_CUSTODY' as const, label: 'Em custódia' }]
    : BASE_PILLS;

  return (
    <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Filtrar integradores por status">
      {pills.map((pill) => {
        const count = summaries.filter((sum) => matchesIntegratorStatusFilter(sum, pill.key)).length;
        const selected = activeFilter === pill.key;
        return (
          <button
            key={pill.key}
            type="button"
            onClick={() => onSelect(pill.key)}
            aria-pressed={selected}
            className={
              selected
                ? 'rounded-full border border-[var(--color-primary)] bg-[var(--color-primary)] px-3 py-1 text-xs font-semibold text-white'
                : 'rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3 py-1 text-xs font-medium text-[var(--color-text-secondary)] hover:border-[var(--color-border-strong)]'
            }
          >
            {pill.label} ({count})
          </button>
        );
      })}
    </div>
  );
}
