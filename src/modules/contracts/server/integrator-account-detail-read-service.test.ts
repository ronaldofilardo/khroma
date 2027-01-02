import { beforeEach, describe, expect, it, vi } from 'vitest';
import { scopeFromRole, type Session, type UserRole } from '@/server/session';
import { getIntegratorAccountDetail } from './integrator-account-detail-read-service';

const mocks = vi.hoisted(() => {
  const createModel = () => ({ findMany: vi.fn(), findFirst: vi.fn(), findUnique: vi.fn() });
  const createTx = () => ({
    consumerAccount: createModel(),
    product: createModel(),
    charge: createModel(),
    equipmentRequest: createModel(),
    integratorMarginConfig: createModel(),
    integratorAccountMarginDefault: createModel(),
  });
  return { createTx, tx: createTx() };
});

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(
    (session: unknown, _p: string, cb: (tx: unknown, s: unknown) => Promise<unknown>) => cb(mocks.tx, session),
  ),
}));

const sessionOf = (role: UserRole = 'INTEGRADOR', orgId = 'org-int-1'): Session => ({
  sessionId: 'sess-1', userId: 'user-1', email: 'op@khroma.test', role,
  organizationId: orgId, scope: scopeFromRole(role), expiresAt: new Date('2026-12-31T23:59:59Z'),
});

beforeEach(() => {
  mocks.tx = mocks.createTx();
  mocks.tx.product.findMany.mockResolvedValue([]);
  mocks.tx.charge.findMany.mockResolvedValue([]);
  mocks.tx.equipmentRequest.findMany.mockResolvedValue([]);
  mocks.tx.integratorMarginConfig.findMany.mockResolvedValue([]);
  mocks.tx.integratorAccountMarginDefault.findUnique.mockResolvedValue(null);
});

describe('getIntegratorAccountDetail', () => {
  it('retorna activeMargins da conta para INTEGRADOR', async () => {
    mocks.tx.consumerAccount.findFirst.mockResolvedValue({ id: 'acc-1', items: [] });
    mocks.tx.integratorMarginConfig.findMany.mockResolvedValue([{ productId: 'srv-1', marginPercent: '30.00' }]);

    const detail = await getIntegratorAccountDetail(sessionOf('INTEGRADOR'), 'acc-1');

    expect(detail?.activeMargins).toHaveLength(1);
    expect(mocks.tx.integratorMarginConfig.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ consumerAccountId: 'acc-1', status: 'ATIVO', deletedAt: null }) }),
    );
  });

  it('não consulta nem retorna margens, cobranças ou pedidos para FUNCIONARIO (RBAC)', async () => {
    mocks.tx.consumerAccount.findFirst.mockResolvedValue({ id: 'acc-1', items: [] });

    const detail = await getIntegratorAccountDetail(sessionOf('FUNCIONARIO'), 'acc-1');

    expect(detail?.activeMargins).toEqual([]);
    expect(detail?.charges).toEqual([]);
    expect(detail?.openRequests).toEqual([]);
    expect(mocks.tx.charge.findMany).not.toHaveBeenCalled();
    expect(mocks.tx.equipmentRequest.findMany).not.toHaveBeenCalled();
    expect(mocks.tx.integratorMarginConfig.findMany).not.toHaveBeenCalled();
    expect(mocks.tx.integratorAccountMarginDefault.findUnique).not.toHaveBeenCalled();
    expect(detail?.marginDefault).toBeNull();
  });

  it('retorna marginDefault travado para INTEGRADOR', async () => {
    mocks.tx.consumerAccount.findFirst.mockResolvedValue({ id: 'acc-1', items: [] });
    mocks.tx.integratorMarginConfig.findMany.mockResolvedValue([]);
    mocks.tx.integratorAccountMarginDefault.findUnique.mockResolvedValue({
      marginPercent: '35.00', includeProductsInMargin: true, lockedAt: new Date('2026-12-10T21:00:00Z'),
    });

    const detail = await getIntegratorAccountDetail(sessionOf('INTEGRADOR'), 'acc-1');

    expect(detail?.marginDefault).toEqual({
      marginPercent: '35.00', includeProductsInMargin: true, lockedAt: new Date('2026-12-10T21:00:00Z'),
    });
  });

  it('retorna null quando conta não pertence ao integrador', async () => {
    mocks.tx.consumerAccount.findFirst.mockResolvedValue(null);

    const detail = await getIntegratorAccountDetail(sessionOf('INTEGRADOR', 'org-int-2'), 'acc-1');

    expect(detail).toBeNull();
  });
});
