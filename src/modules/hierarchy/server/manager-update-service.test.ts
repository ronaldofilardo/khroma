import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { updateManager } from './manager-update-service';

const ORG_ID = '11111111-1111-4111-8111-111111111111';

const { mockTx } = vi.hoisted(() => ({
  mockTx: {
    organization: { findUnique: vi.fn(), update: vi.fn() },
    user: { findUnique: vi.fn(), update: vi.fn() },
    dddRoute: { findMany: vi.fn(), deleteMany: vi.fn(), upsert: vi.fn() },
    auditLog: { create: vi.fn() },
  },
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s, _p, cb: (tx: unknown) => unknown) => cb(mockTx)),
}));
vi.mock('@/lib/logger', () => ({ createCorrelationId: vi.fn().mockReturnValue('corr-1') }));

const SUPORTE: Session = {
  sessionId: 's-1', userId: 'u-1', organizationId: 'sup-org',
  role: 'SUPORTE', scope: 'SUPORTE', email: 's@khroma.com', expiresAt: new Date(),
};

const VALID_INPUT = {
  id: ORG_ID, name: 'Gestor Sul', fullName: 'Maria', email: 'maria@sul.com',
  isDistributor: true, commissionPercent: 12, assignedDdds: '41, 42',
};

describe('updateManager', () => {
  it('bloqueia GESTOR e INTEGRADOR', async () => {
    const gestor: Session = { ...SUPORTE, role: 'GESTOR', scope: 'GESTOR', organizationId: ORG_ID };
    await expect(updateManager(gestor, VALID_INPUT)).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('rejeita organização ausente ou deletada', async () => {
    mockTx.organization.findUnique.mockResolvedValueOnce(null);
    await expect(updateManager(SUPORTE, VALID_INPUT)).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('rejeita troca de e-mail para endereço já cadastrado', async () => {
    mockTx.organization.findUnique.mockResolvedValueOnce({
      id: ORG_ID, name: 'Gestor', kind: 'PARCEIRA', deletedAt: null, isDistributor: false,
      commissionPercent: 10, users: [{ id: 'u-2', fullName: 'Maria', email: 'antigo@sul.com' }],
    });
    mockTx.user.findUnique.mockResolvedValueOnce({ id: 'u-9' });
    await expect(updateManager(SUPORTE, VALID_INPUT)).rejects.toMatchObject({ code: 'CONFLICT' });
  });

  it('atualiza gestor, sincroniza DDDs e grava auditoria completa', async () => {
    mockTx.organization.findUnique.mockResolvedValueOnce({
      id: ORG_ID, name: 'Gestor', kind: 'PARCEIRA', deletedAt: null, isDistributor: false,
      commissionPercent: 10, users: [{ id: 'u-2', fullName: 'Maria', email: 'maria@sul.com' }],
    });
    mockTx.organization.update.mockResolvedValueOnce({
      id: ORG_ID, name: 'Gestor Sul', isDistributor: true, commissionPercent: 12,
    });
    mockTx.dddRoute.findMany.mockResolvedValueOnce([{ ddd: '41' }]);

    const updated = await updateManager(SUPORTE, { ...VALID_INPUT, cep: '80000-000', phone: '41999999999' });
    expect(updated.id).toBe(ORG_ID);
    expect(mockTx.user.update).toHaveBeenCalledTimes(1);
    expect(mockTx.dddRoute.deleteMany).toHaveBeenCalledTimes(1);
    expect(mockTx.auditLog.create).toHaveBeenCalledTimes(1);
  });
});
