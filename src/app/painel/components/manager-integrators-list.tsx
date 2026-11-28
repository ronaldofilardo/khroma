'use client';

import type { IntegratorItem } from './integrator-fields';
import { ManagerIntegratorRow } from './manager-integrator-row';

export function ManagerIntegratorsList({
  integrators,
  onEdit,
}: {
  readonly integrators: readonly IntegratorItem[];
  readonly onEdit: (integrator: IntegratorItem) => void;
}) {
  if (integrators.length === 0) {
    return (
      <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-3 text-center text-xs text-[var(--color-text-muted)]">
        Nenhum integrador vinculado a esta carteira regional.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
        Integradores na Carteira ({integrators.length})
      </div>
      {integrators.map((integrator) => (
        <ManagerIntegratorRow
          key={integrator.id}
          integrator={integrator}
          onEdit={onEdit}
        />
      ))}
    </div>
  );
}
