import { executeTenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import {
  calculateOnboardingProgress,
  markStepAsCompleted,
} from '@/modules/onboarding/domain/onboarding-rules';
import type { OnboardingStatusDto } from './onboarding-read-service';

export { getOnboardingStatus } from './onboarding-read-service';

export async function completeOnboardingStep(
  session: Session,
  stepId: string,
  totalSteps = 4,
): Promise<OnboardingStatusDto> {
  return executeTenantTransaction(session, 'session:read-own', async (tx) => {
    if (typeof tx.$queryRaw === 'function') {
      await tx.$queryRaw`SELECT "id" FROM "users" WHERE "id" = ${session.userId}::uuid FOR UPDATE`;
    }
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
