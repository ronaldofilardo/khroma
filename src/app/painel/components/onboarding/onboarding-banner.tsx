'use client';

import { useState, useTransition } from 'react';
import { useToast } from '@/design-system/feedback/toast-context';
import { dismissOnboardingAction, resetOnboardingAction } from '@/app/painel/actions/onboarding-actions';
import { ROLE_CHECKLISTS } from './role-checklists';
import { OnboardingStepRow } from './onboarding-step-row';

type OnboardingBannerProps = {
  readonly userRole: string;
  readonly completedSteps: readonly string[];
  readonly isDismissed: boolean;
  readonly progressPercent: number;
};

export function OnboardingBanner({
  userRole,
  completedSteps,
  isDismissed,
  progressPercent,
}: OnboardingBannerProps) {
  const [isPending, startTransition] = useTransition();
  const [isExpanded, setIsExpanded] = useState(!isDismissed);
  const { showToast } = useToast();
  const steps = ROLE_CHECKLISTS[userRole] ?? [];
  if (steps.length === 0) return null;

  function handleDismiss() {
    startTransition(async () => {
      await dismissOnboardingAction();
      setIsExpanded(false);
      showToast('Guia de onboarding ocultado.', 'info');
    });
  }

  function handleReopen() {
    startTransition(async () => {
      await resetOnboardingAction();
      setIsExpanded(true);
    });
  }

  if (!isExpanded) {
    return (
      <div className="flex items-center justify-between rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-elevated)] px-4 py-2 text-xs">
        <span className="text-[var(--color-text-secondary)]">
          Progresso inicial: <strong className="text-[var(--color-text-primary)]">{progressPercent}%</strong>
        </span>
        <button type="button" onClick={handleReopen} disabled={isPending} className="text-xs font-semibold text-sky-400 hover:underline">
          Exibir guia de primeiros passos
        </button>
      </div>
    );
  }

  return (
    <section aria-label="Guia de primeiros passos" className="flex flex-col gap-4 rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-surface-elevated)] p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[var(--color-text-primary)]">Primeiros Passos — Boas-vindas ao KHROMA CRM</h3>
          <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">Complete os passos essenciais para iniciar sua operação. Operações individuais podem dispensar equipes.</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold text-sky-400">{progressPercent}% concluído</span>
          <button type="button" onClick={handleDismiss} disabled={isPending} className="text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
            Ocultar guia ✕
          </button>
        </div>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-surface)]">
        <div className="h-full bg-sky-500 transition-all duration-300" style={{ width: `${progressPercent}%` }} />
      </div>
      <div className="flex flex-col gap-2">
        {steps.map((step) => (
          <OnboardingStepRow key={step.id} step={step} isCompleted={completedSteps.includes(step.id)} totalSteps={steps.length} />
        ))}
      </div>
    </section>
  );
}
