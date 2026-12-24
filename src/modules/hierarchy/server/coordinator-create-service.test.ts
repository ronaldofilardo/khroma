import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { createCoordinator } from './coordinator-create-service';

const ORG_ID = '11111111-1111-4111-8111-111111111111';

const { mockTx } = vi.hoisted(() => ({
  mockTx: {
    organization: { findUnique: vi.fn() },
    user: { findUnique: vi.fn(), create: vi.fn() },
    auditLog: { create: vi.fn() },
  },
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s, _p, cb: (tx: unknown) => unknown) => cb(mockTx)),
}));
vi.mock('@/server/password', () => ({ createPasswordHash: vi.fn().mockResolvedValue('hash') }));
vi.mock('@/lib/logger', () => ({ createCorrelationId: vi.fn().mockReturnValue('corr-1') }));

const GESTOR: Session = {
  sessionId: 's-1', userId: 'u-1', organizationId: ORG_ID,
  role: 'GESTOR', scope: 'GESTOR', email: 'g@khroma.com', expiresAt: new Date(),
};

const VALID_INPUT = {
  fullName: 'Coord Teste', email: 'coord@khroma.com', password: 'StrongPassword#123',
};

describe('createCoordinator', () => {
  it('bloqueia INTEGRADOR', async () => {
    const integrator: Session = { ...GESTOR, role: 'INTEGRADOR', scope: 'INTEGRADOR' };
    await expect(createCoordinator(integrator, VALID_INPUT)).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('rejeita quando SUPORTE não informa managerOrganizationId', async () => {
    const suporte: Session = { ...GESTOR, role: 'SUPORTE', scope: 'SUPORTE' };
    await expect(createCoordinator(suporte, VALID_INPUT)).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('rejeita e-mail duplicado', async () => {
    mockTx.organization.findUnique.mockResolvedValueOnce({
      id: ORG_ID, kind: 'PARCEIRA', managerId: null, deletedAt: null, users: [{ id: 'g-1' }],
    });
    mockTx.user.findUnique.mockResolvedValueOnce({ id: 'existing' });
    await expect(createCoordinator(GESTOR, VALID_INPUT)).rejects.toMatchObject({ code: 'CONFLICT' });
  });

  it('cria coordenador e grava auditoria', async () => {
    mockTx.organization.findUnique.mockResolvedValueOnce({
      id: ORG_ID, kind: 'PARCEIRA', managerId: null, deletedAt: null, users: [{ id: 'g-1' }],
    });
    mockTx.user.findUnique.mockResolvedValueOnce(null);
    mockTx.user.create.mockResolvedValueOnce({ id: 'c-1', email: 'coord@khroma.com', fullName: 'Coord Teste', role: 'COORDENADOR' });

    const result = await createCoordinator(GESTOR, VALID_INPUT);
    expect(result.user.role).toBe('COORDENADOR');
    expect(mockTx.auditLog.create).toHaveBeenCalledTimes(1);
  });
});
