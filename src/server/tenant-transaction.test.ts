import { beforeEach, describe, expect, it, vi } from 'vitest';
import { scopeFromRole, type Session } from './session';

const mocks = vi.hoisted(() => {
  const tx = { $executeRaw: vi.fn() };
  return {
    tx,
    transaction: vi.fn(async (callback: (txArg: unknown) => Promise<unknown>) => callback(tx)),
    assertAuthorized: vi.fn(),
    assertAcceptancesUpToDate: vi.fn(),
  };
});

vi.mock('@/lib/prisma', () => ({ prisma: { $transaction: mocks.transaction } }));
vi.mock('@/server/authorize', () => ({ assertAuthorized: mocks.assertAuthorized }));
vi.mock('@/server/acceptance-guard', () => ({
  assertAcceptancesUpToDate: mocks.assertAcceptancesUpToDate,
}));

import { executeTenantTransaction } from './tenant-transaction';

function buildSession(role: Session['role']): Session {
  return {
    sessionId: 'sess-1',
    userId: 'user-1',
    email: 'user@khroma.test',
    role,
    organizationId: 'org-1',
    scope: scopeFromRole(role),
    expiresAt: new Date('2027-01-01T00:00:00Z'),
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('executeTenantTransaction', () => {
  it('consolida os set_config iniciais em 1 query e faz 2 queries para INTEGRADOR', async () => {
    const result = await executeTenantTransaction(
      buildSession('INTEGRADOR'),
      'conta:manage',
      async () => 'ok',
    );

    expect(result).toBe('ok');
    expect(mocks.tx.$executeRaw).toHaveBeenCalledTimes(2);
    expect(mocks.transaction).toHaveBeenCalledWith(expect.any(Function), {
      maxWait: 5_000,
      timeout: 10_000,
    });
  });

  it('executa apenas 1 query set_config para SUPORTE e aceita timeout customizado', async () => {
    await executeTenantTransaction(
      buildSession('SUPORTE'),
      'conta:manage',
      async () => 'ok',
      { timeout: 30_000 },
    );

    expect(mocks.tx.$executeRaw).toHaveBeenCalledTimes(1);
    expect(mocks.transaction).toHaveBeenCalledWith(expect.any(Function), {
      maxWait: 5_000,
      timeout: 30_000,
    });
  });
});
