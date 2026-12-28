'use client';

import { useTransition } from 'react';
import Link from 'next/link';
import { useToast } from '@/design-system/feedback/toast-context';
import { Badge } from '@/design-system/primitives/badge';
import { completeOnboardingStepAction } from '@/app/painel/actions/onboarding-actions';
import type { OnboardingStepDefinition } from './role-checklists';
import { Heading } from '@/design-system/typography/heading';

type OnboardingStepRowProps = {
  readonly step: OnboardingStepDefinition;
  readonly isCompleted: boolean;
  readonly totalSteps: number;
  /** Quando true, sucesso não gera toast (apenas erros aparecem). */
  readonly quietSuccess: boolean;
};

export function OnboardingStepRow({ step, isCompleted, totalSteps, quietSuccess }: OnboardingStepRowProps) {
  const [isPending, startTransition] = useTransition();
  const { showToast } = useToast();

  function handleMarkStep(kind: 'SOLO' | 'MANUAL') {
    startTransition(async () => {
      const response = await completeOnboardingStepAction(step.id, totalSteps);
      if (!response.ok) {
        showToast(response.message || 'Não foi possível concluir a etapa. Tente novamente.', 'error');
        return;
      }
      if (!quietSuccess) {
        const message =
          kind === 'SOLO'
            ? `Etapa "${step.title}" dispensada (operação individual).`
            : `Etapa "${step.title}" concluída.`;
        showToast(message, 'success');
      }
    });
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <span
          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
            isCompleted
              ? 'bg-[var(--status-active-text)] text-[var(--text-inverse)]'
              : 'border border-[var(--color-border-strong)] text-[var(--color-text-secondary)]'
          }`}
        >
          {isCompleted ? 'OK' : '•'}
        </span>
        <div>
          <Heading as="h4" variant="card">{step.title}</Heading>
          <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">{step.description}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 self-end sm:self-center">
        {isCompleted ? (
          <Badge tone="success">Concluído</Badge>
        ) : (
          <>
            {step.isSoloDismissable && (
              <button
                type="button"
                onClick={() => handleMarkStep('SOLO')}
                disabled={isPending}
                className="rounded-[var(--radius-md)] border border-[var(--color-border-strong)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-secondary)] transition hover:bg-[var(--surface-subtle)] disabled:opacity-50"
              >
                {step.soloDismissLabel ?? 'Operação individual'}
              </button>
            )}
            {step.completionMode === 'MANUAL' && (
              <button
                type="button"
                onClick={() => handleMarkStep('MANUAL')}
                disabled={isPending}
                className="rounded-[var(--radius-md)] border border-[var(--color-border-strong)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-secondary)] transition hover:bg-[var(--surface-subtle)] disabled:opacity-50"
              >
                Marcar como concluído
              </button>
            )}
            <Link
              href={step.actionHref}
              className="rounded-[var(--radius-md)] bg-[var(--accent-brand)] px-3 py-1 text-xs font-semibold text-[var(--accent-brand-contrast)] transition hover:bg-[var(--accent-brand-hover)]"
            >
              {step.actionLabel}
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
