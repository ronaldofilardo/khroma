import { beforeEach, describe, expect, it, vi } from 'vitest';
import { scopeFromRole, type Session, type UserRole } from '@/server/session';
import { listIntegratorPanel } from './integrator-panel-read-service';

const mocks = vi.hoisted(() => {
  const createModel = () => ({ findMany: vi.fn() });
  const createTx = () => ({
    consumerAccount: createModel(),
    product: createModel(),
    charge: createModel(),
    equipmentRequest: createModel(),
  });
  return { createTx, tx: createTx() };
});

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(
    (session: unknown, _p: string, cb: (tx: unknown, s: unknown) => Promise<unknown>) => cb(mocks.tx, session),
  ),
}));

vi.mock('@/server/catalog-cache', () => ({
  getCachedPartnerProducts: vi.fn(async () => []),
}));

vi.mock('@/modules/equipment/server/xeqmate-account-signal-read', () => ({
  loadXeqmateSignalsByAccounts: vi.fn(async () => new Map()),
}));

const sessionOf = (role: UserRole): Session => ({
  sessionId: 'sess-1', userId: 'user-1', email: 'op@khroma.test', role,
  organizationId: 'org-int-1', scope: scopeFromRole(role), expiresAt: new Date('2026-12-31T23:59:59Z'),
});

beforeEach(() => {
  mocks.tx = mocks.createTx();
  mocks.tx.consumerAccount.findMany.mockResolvedValue([]);
  mocks.tx.charge.findMany.mockResolvedValue([]);
  mocks.tx.equipmentRequest.findMany.mockResolvedValue([]);
});

describe('listIntegratorPanel', () => {
  it('não consulta cobranças nem pedidos de equipamento para FUNCIONARIO', async () => {
    const result = await listIntegratorPanel(sessionOf('FUNCIONARIO'));

    expect(result.charges).toEqual([]);
    expect(result.openRequests).toEqual([]);
    expect(mocks.tx.charge.findMany).not.toHaveBeenCalled();
    expect(mocks.tx.equipmentRequest.findMany).not.toHaveBeenCalled();
  });

  it('consulta cobranças e pedidos de equipamento para INTEGRADOR', async () => {
    await listIntegratorPanel(sessionOf('INTEGRADOR'));

    expect(mocks.tx.charge.findMany).toHaveBeenCalledTimes(1);
    expect(mocks.tx.equipmentRequest.findMany).toHaveBeenCalledTimes(1);
  });
});
