import { executeTenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import {
  calculateOnboardingProgress,
  markStepAsCompleted,
} from '@/modules/onboarding/domain/onboarding-rules';

export type OnboardingStatusDto = {
  readonly isDismissed: boolean;
  readonly isCompleted: boolean;
  readonly completedSteps: readonly string[];
  readonly progressPercent: number;
};

export async function getOnboardingStatus(
  session: Session,
  totalSteps = 4,
): Promise<OnboardingStatusDto> {
  return executeTenantTransaction(session, 'session:read-own', async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: session.userId },
      select: {
        onboardedAt: true,
        onboardingDismissedAt: true,
        onboardingCompletedSteps: true,
      },
    });

    const completed = user?.onboardingCompletedSteps ?? [];
    const isDismissed = Boolean(user?.onboardingDismissedAt);
    const isCompleted = Boolean(user?.onboardedAt) || completed.length >= totalSteps;
    const progress = calculateOnboardingProgress(completed, totalSteps);

    return {
      isDismissed,
      isCompleted,
      completedSteps: completed,
      progressPercent: progress,
    };
  });
}

export async function completeOnboardingStep(
  session: Session,
  stepId: string,
  totalSteps = 4,
): Promise<OnboardingStatusDto> {
  return executeTenantTransaction(session, 'session:read-own', async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: session.userId },
      select: {
        onboardingCompletedSteps: true,
      },
    });

    const current = user?.onboardingCompletedSteps ?? [];
    const updated = markStepAsCompleted(stepId, current);
    const isNowCompleted = updated.length >= totalSteps;

    const saved = await tx.user.update({
      where: { id: session.userId },
      data: {
        onboardingCompletedSteps: updated,
        onboardedAt: isNowCompleted ? new Date() : undefined,
      },
      select: {
        onboardedAt: true,
        onboardingDismissedAt: true,
        onboardingCompletedSteps: true,
      },
    });

    return {
      isDismissed: Boolean(saved.onboardingDismissedAt),
      isCompleted: Boolean(saved.onboardedAt),
      completedSteps: saved.onboardingCompletedSteps,
      progressPercent: calculateOnboardingProgress(saved.onboardingCompletedSteps, totalSteps),
    };
  });
}

export async function dismissOnboarding(session: Session): Promise<void> {
  await executeTenantTransaction(session, 'session:read-own', async (tx) => {
    await tx.user.update({
      where: { id: session.userId },
      data: {
        onboardingDismissedAt: new Date(),
      },
    });
  });
}

export async function resetOnboarding(session: Session): Promise<void> {
  await executeTenantTransaction(session, 'session:read-own', async (tx) => {
    await tx.user.update({
      where: { id: session.userId },
      data: {
        onboardingDismissedAt: null,
      },
    });
  });
}
