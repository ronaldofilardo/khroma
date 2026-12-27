'use client';

import clsx from 'clsx';
import { Fragment } from 'react';
import type { DiagramNode } from '@/app/academy/content/flowchart-types';

type FlowStepsRowProps = {
  readonly steps: readonly DiagramNode[];
  readonly activeStepId: string | null;
  readonly onSelectStep: (stepId: string | null) => void;
};

/** Linha horizontal rolável com as etapas clicáveis do fluxo. */
export function FlowStepsRow({ steps, activeStepId, onSelectStep }: FlowStepsRowProps) {
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
      {steps.map((step, stepIndex) => {
        const isSelected = step.id === activeStepId;
        return (
          <Fragment key={step.id}>
            <button
              type="button"
              aria-expanded={isSelected}
              onClick={() => onSelectStep(isSelected ? null : step.id)}
              className={clsx(
                'shrink-0 whitespace-nowrap rounded-[var(--radius-md)] border px-2.5 py-1.5 text-xs font-medium transition-colors',
                isSelected
                  ? 'border-[var(--accent-brand)] bg-[var(--accent-brand-subtle)] text-[var(--accent-brand-text)]'
                  : 'border-[var(--border-default)] bg-[var(--surface-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)]',
              )}
            >
              {stepIndex + 1}. {step.label}
            </button>
            {stepIndex < steps.length - 1 ? (
              <span aria-hidden="true" className="shrink-0 text-xs font-bold text-[var(--text-muted)]">→</span>
            ) : null}
          </Fragment>
        );
      })}
    </div>
  );
}
