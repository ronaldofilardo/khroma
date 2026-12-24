import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { ForbiddenError } from '@/server/errors';

const mockTx = {
  organization: { findMany: vi.fn() },
  consumerAccount: { groupBy: vi.fn(), findMany: vi.fn() },
  contractItem: { groupBy: vi.fn() },
  charge: { groupBy: vi.fn() },
};

const mocks = vi.hoisted(() => ({
  aggregate: vi.fn(() => [{ ddd: '11' }]),
  buildMaps: vi.fn(() => ({})),
  mapRow: vi.fn((acc: { id: string }) => ({ id: acc.id })),
  loadSignals: vi.fn(() => new Map()),
}));

vi.mock('@/server/authorize', () => ({ assertAuthorized: vi.fn() }));
vi.mock('@/modules/hierarchy/domain/support-overview-rules', () => ({ aggregateSupportRegions: mocks.aggregate }));
vi.mock('@/modules/hierarchy/server/support-overview-stats', () => ({ buildOrgStatsMaps: mocks.buildMaps }));
vi.mock('@/modules/hierarchy/server/support-overview-mapper', () => ({ mapSupportConsumerRow: mocks.mapRow }));
vi.mock('@/modules/equipment/server/xeqmate-account-signal-read', () => ({ loadXeqmateSignalsByAccounts: mocks.loadSignals }));
vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(
    async (_session: Session, _perm: string, callback: (tx: typeof mockTx) => Promise<unknown>) =>
      callback(mockTx),
  ),
}));

import { getSupportOverview } from './support-overview-read';

const supportSession: Session = {
  sessionId: 'sess-1',
  expiresAt: new Date('2099-01-01T00:00:00.000Z'),
  userId: 'u-1', organizationId: 'org-s', email: 's@khroma.local', role: 'SUPORTE', scope: 'SUPORTE',
};

describe('getSupportOverview', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTx.organization.findMany.mockResolvedValue([{ id: 'int-1', name: 'Int 1', phone: '(11) 99999-0000' }]);
    mockTx.consumerAccount.groupBy.mockResolvedValue([]);
    mockTx.contractItem.groupBy.mockResolvedValue([]);
    mockTx.charge.groupBy.mockResolvedValue([]);
    mockTx.consumerAccount.findMany.mockResolvedValue([
      { id: 'acc-1', organizationId: 'int-1', items: [{ status: 'LIGADO', activationStatus: 'ATIVO' }] },
    ]);
  });

  it('bloqueia perfil diferente de SUPORTE', async () => {
    await expect(
      getSupportOverview({ ...supportSession, role: 'GESTOR', scope: 'GESTOR' }),
    ).rejects.toThrow(ForbiddenError);
  });

  it('retorna regiões e consumidores com e sem filtros de DDD e busca', async () => {
    const res = await getSupportOverview(supportSession, { ddd: '11', search: 'Cliente' });
    expect(res.regions).toEqual([{ ddd: '11' }]);
    expect(res.consumers).toEqual([{ id: 'acc-1' }]);

    await getSupportOverview(supportSession);
    expect(mockTx.consumerAccount.findMany).toHaveBeenCalledTimes(2);
  });
});
