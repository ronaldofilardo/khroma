'use client';

import { useState, useTransition } from 'react';
import { useToast } from '@/design-system/feedback/toast-context';
import { dismissOnboardingAction, resetOnboardingAction } from '@/app/painel/actions/onboarding-actions';
import { getAcademyHrefForRole } from '@/app/painel/components/academy-links';
import { ROLE_CHECKLISTS, isOptionalOnboarding } from './role-checklists';
import { OnboardingStepRow } from './onboarding-step-row';
import { OnboardingCollapsedBar } from './onboarding-collapsed-bar';
import { OnboardingExpandedHeader } from './onboarding-expanded-header';

type OnboardingBannerProps = {
  readonly userRole: string;
  readonly completedSteps: readonly string[];
  readonly isDismissed: boolean;
  readonly progressPercent: number;
};

/**
 * Guia de primeiros passos. Perfis opcionais (SUPORTE) começam recolhidos
 * e recebem feedback silencioso: só erros aparecem em toast.
 */
export function OnboardingBanner({
  userRole,
  completedSteps,
  isDismissed,
  progressPercent,
}: OnboardingBannerProps) {
  const [isPending, startTransition] = useTransition();
  const optional = isOptionalOnboarding(userRole);
  const [isExpanded, setIsExpanded] = useState(!isDismissed && !optional);
  const { showToast } = useToast();
  const steps = ROLE_CHECKLISTS[userRole] ?? [];
  if (steps.length === 0) return null;

  function handleDismiss() {
    startTransition(async () => {
      const response = await dismissOnboardingAction();
      if (!response.ok) {
        showToast(response.message, 'error');
        return;
      }
      setIsExpanded(false);
      if (!optional) showToast('Guia de onboarding ocultado.', 'info');
    });
  }

  function handleReopen() {
    startTransition(async () => {
      const response = await resetOnboardingAction();
      if (!response.ok) {
        showToast(response.message, 'error');
        return;
      }
      setIsExpanded(true);
    });
  }

  if (!isExpanded) {
    return (
      <OnboardingCollapsedBar
        optional={optional}
        progressPercent={progressPercent}
        isPending={isPending}
        onReopen={handleReopen}
      />
    );
  }

  return (
    <section
      aria-label="Guia de primeiros passos"
      className="flex flex-col gap-4 rounded-xl border border-[var(--color-border-strong)] bg-[var(--surface-card)] p-5 shadow-sm"
    >
      <OnboardingExpandedHeader
        optional={optional}
        progressPercent={progressPercent}
        isPending={isPending}
        onDismiss={handleDismiss}
        academyHref={getAcademyHrefForRole(userRole, '/painel')}
      />
      <div className="flex flex-col gap-2">
        {steps.map((step) => (
          <OnboardingStepRow
            key={step.id}
            step={step}
            isCompleted={completedSteps.includes(step.id)}
            totalSteps={steps.length}
            quietSuccess={optional}
          />
        ))}
      </div>
    </section>
  );
}
