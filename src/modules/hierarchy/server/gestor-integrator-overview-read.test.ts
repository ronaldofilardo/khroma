import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { ForbiddenError, NotFoundError } from '@/server/errors';

const mockTx = {
  organization: { findFirst: vi.fn() },
  consumerAccount: { findMany: vi.fn() },
};

const mocks = vi.hoisted(() => ({
  queryHealth: vi.fn(),
  pickLatest: vi.fn(),
  mapRow: vi.fn(),
}));

vi.mock('@/server/authorize', () => ({ assertAuthorized: vi.fn() }));
vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(
    async (_session: Session, _perm: string, callback: (tx: typeof mockTx) => Promise<unknown>) =>
      callback(mockTx),
  ),
}));
vi.mock('@/modules/billing/server/gestor-health-repository', () => ({
  queryChargeHealthRows: mocks.queryHealth,
}));
vi.mock('./gestor-integrator-overview-mapper', () => ({
  pickLatestChargeByConsumer: mocks.pickLatest,
  mapConsumerOverviewRow: mocks.mapRow,
}));

import { getIntegratorConsumersOverview } from './gestor-integrator-overview-read';

const gestorSession: Session = {
  sessionId: 'sess-1',
  expiresAt: new Date('2099-01-01T00:00:00.000Z'),
  userId: 'user-g',
  organizationId: 'org-g',
  email: 'g@khroma.local',
  role: 'GESTOR', scope: 'GESTOR',
};

describe('getIntegratorConsumersOverview', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTx.consumerAccount.findMany.mockResolvedValue([{ id: 'acc-1' }]);
    mocks.queryHealth.mockResolvedValue([]);
    mocks.pickLatest.mockReturnValue(new Map());
    mocks.mapRow.mockReturnValue({ id: 'acc-1', name: 'Cliente A' });
  });

  it('bloqueia perfil diferente de GESTOR/SUPORTE', async () => {
    await expect(
      getIntegratorConsumersOverview({ ...gestorSession, role: 'INTEGRADOR' }, 'int-1'),
    ).rejects.toThrow(ForbiddenError);
  });

  it('lança NotFoundError para integrador inexistente e ForbiddenError fora da carteira', async () => {
    mockTx.organization.findFirst.mockResolvedValueOnce(null);
    await expect(getIntegratorConsumersOverview(gestorSession, 'int-1')).rejects.toThrow(NotFoundError);

    mockTx.organization.findFirst.mockResolvedValueOnce({ id: 'int-1', managerId: 'other-org' });
    await expect(getIntegratorConsumersOverview(gestorSession, 'int-1')).rejects.toThrow(ForbiddenError);
  });

  it('retorna overview para GESTOR da carteira e para SUPORTE', async () => {
    mockTx.organization.findFirst.mockResolvedValue({ id: 'int-1', managerId: 'org-g' });
    expect(await getIntegratorConsumersOverview(gestorSession, 'int-1')).toEqual([{ id: 'acc-1', name: 'Cliente A' }]);

    const supportSession: Session = { ...gestorSession, role: 'SUPORTE', scope: 'SUPORTE' };
    expect(await getIntegratorConsumersOverview(supportSession, 'int-1')).toEqual([{ id: 'acc-1', name: 'Cliente A' }]);
  });
});
