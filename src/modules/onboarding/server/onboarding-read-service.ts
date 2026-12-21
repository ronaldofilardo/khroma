import { executeTenantTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { calculateOnboardingProgress } from '@/modules/onboarding/domain/onboarding-rules';
import { resolveAutoCompletedSteps } from './onboarding-progress-resolver';

export type OnboardingStatusDto = {
  readonly isDismissed: boolean;
  readonly isCompleted: boolean;
  readonly completedSteps: readonly string[];
  readonly progressPercent: number;
};

export async function queryOnboardingStatusTx(
  tx: TenantTransaction,
  session: Session,
  totalSteps = 4,
): Promise<OnboardingStatusDto> {
  const [user, autoSteps] = await Promise.all([
    tx.user.findUnique({
      where: { id: session.userId },
      select: {
        onboardedAt: true,
        onboardingDismissedAt: true,
        onboardingCompletedSteps: true,
      },
    }),
    resolveAutoCompletedSteps(tx, session),
  ]);

  const merged = Array.from(new Set([...(user?.onboardingCompletedSteps ?? []), ...autoSteps]));
  const isDismissed = Boolean(user?.onboardingDismissedAt);
  const isNowCompleted = merged.length >= totalSteps;

  if (isNowCompleted && user && user.onboardedAt === null) {
    await tx.user.update({
      where: { id: session.userId },
      data: { onboardedAt: new Date() },
    });
  }

  return {
    isDismissed,
    isCompleted: Boolean(user?.onboardedAt) || isNowCompleted,
    completedSteps: merged,
    progressPercent: calculateOnboardingProgress(merged, totalSteps),
  };
}

export async function getOnboardingStatus(
  session: Session,
  totalSteps = 4,
): Promise<OnboardingStatusDto> {
  return executeTenantTransaction(session, 'session:read-own', (tx) =>
    queryOnboardingStatusTx(tx, session, totalSteps),
  );
}
