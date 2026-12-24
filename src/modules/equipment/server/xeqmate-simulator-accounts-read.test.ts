import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { ForbiddenError } from '@/server/errors';

const mockTx = {
  consumerAccount: { findMany: vi.fn() },
  organization: { findMany: vi.fn() },
};

const mocks = vi.hoisted(() => ({ loadSignals: vi.fn() }));

vi.mock('@/server/authorize', () => ({ assertAuthorized: vi.fn() }));
vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(
    async (_session: Session, _perm: string, callback: (tx: typeof mockTx) => Promise<unknown>) =>
      callback(mockTx),
  ),
}));
vi.mock('./xeqmate-account-signal-read', () => ({ loadXeqmateSignalsByAccounts: mocks.loadSignals }));

import { listSimulatorTargetAccounts } from './xeqmate-simulator-accounts-read';

const supportSession: Session = {
  sessionId: 'sess-1',
  expiresAt: new Date('2099-01-01T00:00:00.000Z'),
  userId: 'u-1', organizationId: 'org-1', email: 's@khroma.local', role: 'SUPORTE', scope: 'SUPORTE',
};

describe('listSimulatorTargetAccounts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejeita escopo diferente de SUPORTE e retorna vazio sem contas', async () => {
    await expect(
      listSimulatorTargetAccounts({ ...supportSession, scope: 'INTEGRADOR' }),
    ).rejects.toThrow(ForbiddenError);

    mockTx.consumerAccount.findMany.mockResolvedValueOnce([]);
    expect(await listSimulatorTargetAccounts(supportSession)).toEqual([]);
  });

  it('mapeia contas com sinal carregado e fallbacks de nome e status', async () => {
    mockTx.consumerAccount.findMany.mockResolvedValueOnce([
      { id: 'a-1', name: 'Conta 1', organizationId: 'org-1', items: [{ id: 'i-1' }] },
      { id: 'a-2', name: 'Conta 2', organizationId: 'org-2', items: [] },
    ]);
    mockTx.organization.findMany.mockResolvedValueOnce([{ id: 'org-1', name: 'Int 1' }]);
    mocks.loadSignals.mockResolvedValueOnce(new Map());

    const res = await listSimulatorTargetAccounts(supportSession);
    expect(res[0]).toMatchObject({ integratorName: 'Int 1', signal: { status: 'AGUARDANDO_SINAL' } });
    expect(res[1]).toMatchObject({ integratorName: 'Integrador', signal: { status: 'INATIVO' } });
  });
});
