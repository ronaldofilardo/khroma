import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { listDddRoutes, upsertDddRoute } from './ddd-route-service';

const ORG_ID = '11111111-1111-4111-8111-111111111111';

const { mockTx } = vi.hoisted(() => ({
  mockTx: {
    dddRoute: { findMany: vi.fn(), findUnique: vi.fn(), upsert: vi.fn() },
    organization: { findFirst: vi.fn() },
  },
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s, _p, cb: (tx: unknown) => unknown) => cb(mockTx)),
}));
vi.mock('@/server/audit', () => ({ recordAudit: vi.fn() }));

const SUPORTE: Session = {
  sessionId: 's-1', userId: 'u-1', organizationId: 'sup-org',
  role: 'SUPORTE', scope: 'SUPORTE', email: 's@khroma.com', expiresAt: new Date(),
};

const VALID_ROUTE = {
  ddd: '11', regionName: 'São Paulo', responsibleType: 'GESTOR',
  responsibleOrgId: ORG_ID, active: true,
};

describe('ddd-route-service', () => {
  it('listDddRoutes lista todas para SUPORTE e filtra por org para GESTOR', async () => {
    mockTx.dddRoute.findMany.mockResolvedValueOnce([{ ddd: '11' }]).mockResolvedValueOnce([]);
    expect(await listDddRoutes(SUPORTE)).toEqual([{ ddd: '11' }]);
    const gestor: Session = { ...SUPORTE, role: 'GESTOR', scope: 'GESTOR', organizationId: ORG_ID };
    expect(await listDddRoutes(gestor)).toEqual([]);
  });

  it('upsertDddRoute bloqueia não-SUPORTE e rejeita parceiro ausente', async () => {
    const gestor: Session = { ...SUPORTE, role: 'GESTOR', scope: 'GESTOR' };
    await expect(upsertDddRoute(gestor, VALID_ROUTE)).rejects.toMatchObject({ code: 'FORBIDDEN' });

    mockTx.organization.findFirst.mockResolvedValueOnce(null);
    await expect(upsertDddRoute(SUPORTE, VALID_ROUTE)).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('upsertDddRoute cria/atualiza rota válida e audita', async () => {
    mockTx.organization.findFirst.mockResolvedValueOnce({ id: ORG_ID, name: 'Gestor SP', kind: 'PARCEIRA' });
    mockTx.dddRoute.findUnique.mockResolvedValueOnce(null);
    mockTx.dddRoute.upsert.mockResolvedValueOnce({ id: 'rt-1', ...VALID_ROUTE });
    const result = await upsertDddRoute(SUPORTE, VALID_ROUTE);
    expect(result.id).toBe('rt-1');
  });
});
