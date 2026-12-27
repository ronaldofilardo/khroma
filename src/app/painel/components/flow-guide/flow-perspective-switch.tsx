'use client';

import clsx from 'clsx';

export type FlowPerspective = 'own' | 'reference';

type FlowPerspectiveSwitchProps = {
  readonly activePerspective: FlowPerspective;
  readonly referenceLabel: string;
  readonly onChange: (nextPerspective: FlowPerspective) => void;
};

/** Alternador segmentado entre o fluxo do próprio papel e o fluxo de consulta. */
export function FlowPerspectiveSwitch({
  activePerspective,
  referenceLabel,
  onChange,
}: FlowPerspectiveSwitchProps) {
  return (
    <div
      role="tablist"
      aria-label="Perspectiva do fluxo"
      className="inline-flex items-center rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)] p-0.5 text-xs"
    >
      <button
        type="button"
        role="tab"
        aria-selected={activePerspective === 'own'}
        onClick={() => onChange('own')}
        className={clsx(
          'rounded-[calc(var(--radius-md)-2px)] px-2.5 py-1 font-medium transition-colors',
          activePerspective === 'own'
            ? 'bg-[var(--surface-card)] text-[var(--text-primary)]'
            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
        )}
      >
        Meu fluxo
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={activePerspective === 'reference'}
        onClick={() => onChange('reference')}
        className={clsx(
          'rounded-[calc(var(--radius-md)-2px)] px-2.5 py-1 font-medium transition-colors',
          activePerspective === 'reference'
            ? 'bg-[var(--surface-card)] text-[var(--text-primary)]'
            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
        )}
      >
        {referenceLabel}
      </button>
    </div>
  );
}
