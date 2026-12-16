import { executeTenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { calculateOnboardingProgress } from '@/modules/onboarding/domain/onboarding-rules';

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
