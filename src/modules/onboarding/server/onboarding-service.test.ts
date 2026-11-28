import { beforeEach, describe, expect, it, vi } from 'vitest';
import { scopeFromRole, type Session } from '@/server/session';
import {
  completeOnboardingStep,
  dismissOnboarding,
  getOnboardingStatus,
  resetOnboarding,
} from './onboarding-service';

const harness = vi.hoisted(() => {
  const user = {
    findUnique: vi.fn(),
    update: vi.fn(),
  };
  const tx = { user };
  return { tx };
});

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback) => callback(harness.tx)),
}));

function makeSession(role: 'GESTOR' | 'INTEGRADOR'): Session {
  return {
    sessionId: 'session-1',
    userId: '11111111-1111-4111-8111-111111111111',
    organizationId: 'org-1',
    role,
    scope: scopeFromRole(role),
    email: 'user@khroma.local',
    expiresAt: new Date(Date.now() + 3600000),
  };
}

describe('onboarding-service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('retorna status correto para usuário sem etapas', async () => {
    const session = makeSession('GESTOR');
    harness.tx.user.findUnique.mockResolvedValue({
      onboardedAt: null,
      onboardingDismissedAt: null,
      onboardingCompletedSteps: [],
    });

    const status = await getOnboardingStatus(session, 4);

    expect(status.isDismissed).toBe(false);
    expect(status.isCompleted).toBe(false);
    expect(status.progressPercent).toBe(0);
  });

  it('completa etapa e calcula progresso', async () => {
    const session = makeSession('INTEGRADOR');
    harness.tx.user.findUnique.mockResolvedValue({
      onboardingCompletedSteps: ['TERMS'],
    });
    harness.tx.user.update.mockResolvedValue({
      onboardedAt: null,
      onboardingDismissedAt: null,
      onboardingCompletedSteps: ['TERMS', 'INTEGRADOR_TEAM'],
    });

    const updated = await completeOnboardingStep(session, 'INTEGRADOR_TEAM', 4);

    expect(updated.completedSteps).toContain('INTEGRADOR_TEAM');
    expect(updated.progressPercent).toBe(50);
  });

  it('dispensa onboarding persistindo data', async () => {
    const session = makeSession('GESTOR');
    harness.tx.user.update.mockResolvedValue({});

    await dismissOnboarding(session);

    expect(harness.tx.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: session.userId },
        data: expect.objectContaining({
          onboardingDismissedAt: expect.any(Date),
        }),
      }),
    );
  });

  it('permite reativar o onboarding', async () => {
    const session = makeSession('GESTOR');
    harness.tx.user.update.mockResolvedValue({});

    await resetOnboarding(session);

    expect(harness.tx.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: session.userId },
        data: { onboardingDismissedAt: null },
      }),
    );
  });
});
