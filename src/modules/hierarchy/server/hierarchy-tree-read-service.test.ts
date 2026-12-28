import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';

const mocks = vi.hoisted(() => ({
  querySuporte: vi.fn(),
  queryGestor: vi.fn(),
  queryTeam: vi.fn(),
  queryBlocked: vi.fn(),
  queryConsumerCounts: vi.fn(),
}));

vi.mock('@/server/authorize', () => ({ assertAuthorized: vi.fn() }));
vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(
    async (_session: Session, _perm: string, callback: (tx: unknown) => Promise<unknown>) => callback({}),
  ),
}));
vi.mock('./hierarchy-tree-repository', () => ({
  querySuporteHierarchyData: mocks.querySuporte,
  queryGestorHierarchyData: mocks.queryGestor,
  queryTeamMembers: mocks.queryTeam,
  queryBlockedIntegratorIds: mocks.queryBlocked,
  queryConsumerCountsByOrgIds: mocks.queryConsumerCounts,
}));

import { listConsumerCountsByIntegrator, listHierarchy } from './hierarchy-tree-read-service';

const baseSession: Session = {
  sessionId: 'sess-1',
  expiresAt: new Date('2099-01-01T00:00:00.000Z'),
  userId: 'u-1', organizationId: 'org-1', email: 's@khroma.local', role: 'SUPORTE', scope: 'SUPORTE',
};

describe('listHierarchy', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.queryBlocked.mockResolvedValue(new Set(['int-1']));
  });

  it('monta árvore completa para SUPORTE', async () => {
    mocks.querySuporte.mockResolvedValueOnce({
      managers: [{ id: 'm-1', commissionPercent: null, integrators: [{ id: 'int-1', commissionPercent: 5 }] }],
      unassignedIntegrators: [{ id: 'int-2', commissionPercent: null }],
      routes: [{ ddd: '11', responsibleOrgId: 'm-1' }],
    });
    const res = await listHierarchy(baseSession);
    expect(res.managers?.[0]).toMatchObject({ commissionPercent: 0, routes: [{ ddd: '11', responsibleOrgId: 'm-1' }] });
    expect(res.managers?.[0]?.integrators[0]).toMatchObject({ commissionPercent: 5, isBlocked: true });
    expect(res.unassignedIntegrators?.[0]).toMatchObject({ commissionPercent: 0, isBlocked: false });
  });

  it('monta árvore para GESTOR e equipe para INTEGRADOR', async () => {
    mocks.queryGestor.mockResolvedValueOnce({
      integrators: [{ id: 'int-1', commissionPercent: 8 }],
      team: [{ id: 'u-2' }],
    });
    const gestorRes = await listHierarchy({ ...baseSession, role: 'GESTOR', scope: 'GESTOR' });
    expect(gestorRes.integrators?.[0]).toMatchObject({ commissionPercent: 8, isBlocked: true });

    mocks.queryTeam.mockResolvedValueOnce([{ id: 'u-3' }]);
    const intRes = await listHierarchy({ ...baseSession, role: 'INTEGRADOR', scope: 'INTEGRADOR' });
    expect(intRes).toEqual({ team: [{ id: 'u-3' }] });
  });

  it('retorna contagem real de clientes por integrador para SUPORTE e objeto vazio sem ids', async () => {
    mocks.queryConsumerCounts.mockResolvedValueOnce({ 'int-1': 5, 'int-2': 1 });
    const counts = await listConsumerCountsByIntegrator(baseSession, ['int-1', 'int-2']);
    expect(counts).toEqual({ 'int-1': 5, 'int-2': 1 });

    const empty = await listConsumerCountsByIntegrator(baseSession, []);
    expect(empty).toEqual({});
    expect(mocks.queryConsumerCounts).toHaveBeenCalledTimes(1);
  });
});
