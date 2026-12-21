import { beforeEach, describe, expect, it, vi } from 'vitest';
import { scopeFromRole, type Session } from '@/server/session';

const mocks = vi.hoisted(() => {
  const tx = {
    legalDocumentVersion: { findMany: vi.fn() },
    acceptance: { findMany: vi.fn() },
    organization: { findUnique: vi.fn() },
    notificationRecipient: { count: vi.fn() },
  };
  return {
    tx,
    executeTenantTransaction: vi.fn(
      async (_session: Session, _permission: string, callback: (txArg: unknown) => Promise<unknown>) => callback(tx),
    ),
    assertAuthorized: vi.fn(),
    markAcceptancesVerifiedInRequest: vi.fn(),
  };
});

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: mocks.executeTenantTransaction,
}));
vi.mock('@/server/authorize', () => ({ assertAuthorized: mocks.assertAuthorized }));
vi.mock('@/server/request-acceptance-cache', () => ({
  markAcceptancesVerifiedInRequest: mocks.markAcceptancesVerifiedInRequest,
}));

import { loadPainelBootstrap } from './painel-bootstrap-service';

function buildSession(role: Session['role']): Session {
  return {
    sessionId: 'sess-1',
    userId: 'user-1',
    organizationId: 'org-1',
    role,
    scope: scopeFromRole(role),
    email: 'user@khroma.test',
    expiresAt: new Date('2027-01-01T00:00:00Z'),
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('loadPainelBootstrap notificações', () => {
  it('inclui unreadNotificationCount para INTEGRADOR na mesma transação', async () => {
    mocks.tx.organization.findUnique
      .mockResolvedValueOnce({ managerId: null })
      .mockResolvedValueOnce({ name: 'Org Alfa', isDistributor: false });
    mocks.tx.legalDocumentVersion.findMany.mockResolvedValueOnce([]);
    mocks.tx.notificationRecipient.count.mockResolvedValueOnce(2).mockResolvedValueOnce(3);

    const result = await loadPainelBootstrap(buildSession('INTEGRADOR'));

    expect(result.unreadNotificationCount).toBe(5);
    expect(mocks.executeTenantTransaction).toHaveBeenCalledTimes(1);
    expect(mocks.tx.notificationRecipient.count).toHaveBeenCalledTimes(2);
  });

  it('não consulta notificações para ESTOQUISTA e retorna 0', async () => {
    mocks.tx.organization.findUnique.mockResolvedValueOnce({ name: 'KHROMA', isDistributor: true });

    const result = await loadPainelBootstrap(buildSession('ESTOQUISTA'));

    expect(result.unreadNotificationCount).toBe(0);
    expect(mocks.tx.notificationRecipient.count).not.toHaveBeenCalled();
  });
});
