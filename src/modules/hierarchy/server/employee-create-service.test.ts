import { describe, expect, it, vi } from 'vitest';
import { scopeFromRole, type Session } from '@/server/session';
import { createEmployee } from './employee-create-service';

const INT_ID = '22222222-2222-4222-8222-222222222222';
const MGR_ID = '11111111-1111-4111-8111-111111111111';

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

const INTEGRADOR: Session = {
  sessionId: 's-1', userId: 'u-1', organizationId: INT_ID,
  role: 'INTEGRADOR', scope: 'INTEGRADOR', email: 'i@khroma.com', expiresAt: new Date(),
};

const VALID_INPUT = {
  fullName: 'Func Teste', email: 'func@khroma.com', password: 'StrongPassword#123',
};

describe('createEmployee', () => {
  it('bloqueia COORDENADOR', async () => {
    const coord: Session = { ...INTEGRADOR, role: 'COORDENADOR', scope: scopeFromRole('COORDENADOR') };
    await expect(createEmployee(coord, VALID_INPUT)).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('rejeita organização ausente ou que não é integrador', async () => {
    mockTx.organization.findUnique.mockResolvedValueOnce(null);
    await expect(createEmployee(INTEGRADOR, VALID_INPUT)).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    mockTx.organization.findUnique.mockResolvedValueOnce({
      id: INT_ID, kind: 'PARCEIRA', managerId: MGR_ID, deletedAt: null, users: [{ role: 'GESTOR' }],
    });
    await expect(createEmployee(INTEGRADOR, VALID_INPUT)).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('rejeita e-mail duplicado', async () => {
    mockTx.organization.findUnique.mockResolvedValueOnce({
      id: INT_ID, kind: 'PARCEIRA', managerId: MGR_ID, deletedAt: null, users: [{ role: 'INTEGRADOR' }],
    });
    mockTx.user.findUnique.mockResolvedValueOnce({ id: 'u-9' });
    await expect(createEmployee(INTEGRADOR, VALID_INPUT)).rejects.toMatchObject({ code: 'CONFLICT' });
  });

  it('cria funcionário e grava auditoria', async () => {
    mockTx.organization.findUnique.mockResolvedValueOnce({
      id: INT_ID, kind: 'PARCEIRA', managerId: MGR_ID, deletedAt: null, users: [{ role: 'INTEGRADOR' }],
    });
    mockTx.user.findUnique.mockResolvedValueOnce(null);
    mockTx.user.create.mockResolvedValueOnce({ id: 'f-1', email: 'func@khroma.com', fullName: 'Func Teste', role: 'FUNCIONARIO' });

    const result = await createEmployee(INTEGRADOR, VALID_INPUT);
    expect(result.user.role).toBe('FUNCIONARIO');
    expect(mockTx.auditLog.create).toHaveBeenCalledTimes(1);
  });
});
