'use client';

import { useTransition } from 'react';
import Link from 'next/link';
import { useToast } from '@/design-system/feedback/toast-context';
import { completeOnboardingStepAction } from '@/app/painel/actions/onboarding-actions';
import type { OnboardingStepDefinition } from './role-checklists';

type OnboardingStepRowProps = {
  readonly step: OnboardingStepDefinition;
  readonly isCompleted: boolean;
  readonly totalSteps: number;
};

export function OnboardingStepRow({ step, isCompleted, totalSteps }: OnboardingStepRowProps) {
  const [isPending, startTransition] = useTransition();
  const { showToast } = useToast();

  function handleSoloDismiss() {
    startTransition(async () => {
      const response = await completeOnboardingStepAction(step.id, totalSteps);
      if (response.ok) {
        showToast('Operação individual registrada com sucesso.', 'success');
      } else {
        showToast(response.message || 'Falha ao registrar.', 'error');
      }
    });
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <span
          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
            isCompleted
              ? 'bg-emerald-500 text-white'
              : 'border border-[var(--color-border-strong)] text-[var(--color-text-secondary)]'
          }`}
        >
          {isCompleted ? '✓' : '•'}
        </span>
        <div>
          <h4 className="text-sm font-semibold text-[var(--color-text-primary)]">{step.title}</h4>
          <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">{step.description}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 self-end sm:self-center">
        {isCompleted ? (
          <span className="rounded bg-emerald-500/10 px-2 py-1 text-xs font-semibold text-emerald-400">
            Concluído
          </span>
        ) : (
          <>
            {step.isSoloDismissable && (
              <button
                type="button"
                onClick={handleSoloDismiss}
                disabled={isPending}
                className="rounded border border-[var(--color-border-strong)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-secondary)] transition hover:bg-[var(--color-surface-hover)] disabled:opacity-50"
              >
                {step.soloDismissLabel ?? 'Operação individual'}
              </button>
            )}
            <Link
              href={step.actionHref}
              className="rounded bg-sky-600 px-3 py-1 text-xs font-semibold text-white transition hover:bg-sky-500"
            >
              {step.actionLabel}
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
