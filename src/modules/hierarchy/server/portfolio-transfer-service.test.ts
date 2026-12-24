import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { ForbiddenError, ValidationError } from '@/server/errors';

const mockTx = {
  organization: { findMany: vi.fn(), updateMany: vi.fn() },
  auditLog: { create: vi.fn() },
};

const mocks = vi.hoisted(() => ({
  departTeam: vi.fn(),
  notifyLink: vi.fn(),
  notifyStatus: vi.fn(),
}));

vi.mock('@/server/authorize', () => ({ assertAuthorized: vi.fn() }));
vi.mock('@/lib/logger', () => ({ createCorrelationId: vi.fn(() => 'corr-1') }));
vi.mock('./portfolio-transfer-departure', () => ({ departOriginManagerTeam: mocks.departTeam }));
vi.mock('./hierarchy-notification-hooks', () => ({
  notifyPortfolioLinkChanged: mocks.notifyLink,
  notifyAccountStatusChanged: mocks.notifyStatus,
}));
vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(
    async (_session: Session, _perm: string, callback: (tx: typeof mockTx) => Promise<unknown>) =>
      callback(mockTx),
  ),
}));

import { transferPortfolio } from './portfolio-transfer-service';

const fromId = '11111111-1111-4111-8111-111111111111';
const toId = '22222222-2222-4222-8222-222222222222';
const supportSession: Session = {
  sessionId: 'sess-1',
  expiresAt: new Date('2099-01-01T00:00:00.000Z'),
  userId: 'u-1', organizationId: 'org-s', email: 's@khroma.local', role: 'SUPORTE', scope: 'SUPORTE',
};

describe('transferPortfolio', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTx.organization.updateMany.mockResolvedValue({ count: 2 });
    mockTx.auditLog.create.mockResolvedValue({});
  });

  it('bloqueia perfil não SUPORTE e payload inválido', async () => {
    await expect(
      transferPortfolio({ ...supportSession, role: 'GESTOR', scope: 'GESTOR' }, {}),
    ).rejects.toThrow(ForbiddenError);

    await expect(transferPortfolio(supportSession, { fromManagerOrgId: 'bad' })).rejects.toThrow(ValidationError);
  });

  it('rejeita quando gestor de origem ou destino é inválido', async () => {
    mockTx.organization.findMany.mockResolvedValueOnce([]);
    await expect(
      transferPortfolio(supportSession, { fromManagerOrgId: fromId, toManagerOrgId: toId, reason: 'Reorganização regional' }),
    ).rejects.toThrow(ValidationError);
  });

  it('transfere carteira, desliga equipe de origem, audita e notifica', async () => {
    mockTx.organization.findMany
      .mockResolvedValueOnce([
        { id: fromId, users: [{ id: 'u-from' }] },
        { id: toId, users: [{ id: 'u-to' }] },
      ])
      .mockResolvedValueOnce([{ id: 'int-1' }, { id: 'int-2' }]);

    const res = await transferPortfolio(supportSession, {
      fromManagerOrgId: fromId,
      toManagerOrgId: toId,
      reason: 'Reorganização regional',
    });
    expect(res).toEqual({ transferredCount: 2 });
    expect(mocks.departTeam).toHaveBeenCalledWith(mockTx, fromId);
    expect(mocks.notifyLink).toHaveBeenCalledTimes(1);
    expect(mocks.notifyStatus).toHaveBeenCalledTimes(2);
  });
});
