import { beforeEach, describe, expect, it, vi } from 'vitest';
import { scopeFromRole, type Session } from '@/server/session';

const mocks = vi.hoisted(() => ({
  executeTenantTransaction: vi.fn(
    async (_session: Session, _permission: string, callback: (tx: unknown) => Promise<unknown>) => callback({}),
  ),
  assertAuthorized: vi.fn(),
  executeStockTrackingTx: vi.fn().mockResolvedValue({ rows: [], totalCount: 0 }),
  queryIntegratorInTransitTx: vi.fn().mockResolvedValue([]),
  queryIntegratorRequestsTx: vi.fn().mockResolvedValue([]),
  queryHardwareProductsTx: vi.fn().mockResolvedValue([]),
  queryIntegratorRoutingTx: vi.fn().mockResolvedValue({ destination: 'SUPORTE' }),
  queryIntegratorConsumersTx: vi.fn().mockResolvedValue([]),
  queryComodatoWithdrawalsTx: vi.fn().mockResolvedValue({ withdrawals: [], withdrawableInventories: [] }),
  queryIntegratorConsolidatedTx: vi.fn().mockResolvedValue({ rows: [], totals: {} }),
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: mocks.executeTenantTransaction,
}));
vi.mock('@/server/authorize', () => ({ assertAuthorized: mocks.assertAuthorized }));
vi.mock('./stock-tracking-read', () => ({ executeStockTrackingTx: mocks.executeStockTrackingTx }));
vi.mock('./equipment-integrator-custody-read', () => ({
  queryIntegratorInTransitTx: mocks.queryIntegratorInTransitTx,
}));
vi.mock('./equipment-request-read', () => ({
  queryIntegratorRequestsTx: mocks.queryIntegratorRequestsTx,
  queryIntegratorRoutingTx: mocks.queryIntegratorRoutingTx,
}));
vi.mock('./equipment-custody-read', () => ({
  queryHardwareProductsTx: mocks.queryHardwareProductsTx,
  queryIntegratorConsumersTx: mocks.queryIntegratorConsumersTx,
}));
vi.mock('@/modules/billing/server/comodato-withdrawal-read-service', () => ({
  queryComodatoWithdrawalsTx: mocks.queryComodatoWithdrawalsTx,
}));
vi.mock('./integrator-consolidated-repository', () => ({
  queryIntegratorConsolidatedTx: mocks.queryIntegratorConsolidatedTx,
}));

import { loadIntegratorEquipmentPageData } from './integrator-equipment-page-read';

function buildSession(role: Session['role']): Session {
  return {
    sessionId: 'sess-1',
    userId: 'user-1',
    organizationId: 'org-1',
    role,
    scope: scopeFromRole(role),
    email: 'integ@khroma.test',
    expiresAt: new Date('2027-01-01T00:00:00Z'),
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('loadIntegratorEquipmentPageData', () => {
  it('valida as 5 permissões e executa as 7 leituras em 1 única transação', async () => {
    mocks.executeTenantTransaction.mockImplementationOnce(
      async (_session: Session, _permission: string, callback: (tx: unknown) => Promise<unknown>) => callback({}),
    );
    mocks.executeStockTrackingTx.mockResolvedValueOnce({ rows: [], totalCount: 0 });
    mocks.queryIntegratorInTransitTx.mockResolvedValueOnce([]);
    mocks.queryIntegratorRequestsTx.mockResolvedValueOnce([]);
    mocks.queryHardwareProductsTx.mockResolvedValueOnce([]);
    mocks.queryIntegratorRoutingTx.mockResolvedValueOnce({ destination: 'SUPORTE' });
    mocks.queryIntegratorConsumersTx.mockResolvedValueOnce([]);
    mocks.queryComodatoWithdrawalsTx.mockResolvedValueOnce({ withdrawals: [], withdrawableInventories: [] });
    mocks.queryIntegratorConsolidatedTx.mockResolvedValueOnce({ rows: [], totals: {} });

    const result = await loadIntegratorEquipmentPageData(buildSession('INTEGRADOR'), {
      page: 1,
      pageSize: 50,
      bucket: 'ALL',
      search: '',
    });

    expect(mocks.executeTenantTransaction).toHaveBeenCalledTimes(1);
    expect(mocks.assertAuthorized).toHaveBeenCalledWith(expect.any(Object), 'equipment:receive');
    expect(mocks.assertAuthorized).toHaveBeenCalledWith(expect.any(Object), 'equipment:request');
    expect(mocks.assertAuthorized).toHaveBeenCalledWith(expect.any(Object), 'config:read');
    expect(mocks.assertAuthorized).toHaveBeenCalledWith(expect.any(Object), 'conta:read');
    expect(mocks.assertAuthorized).toHaveBeenCalledWith(expect.any(Object), 'billing:read');
    expect(mocks.executeStockTrackingTx).toHaveBeenCalledTimes(1);
    expect(mocks.queryIntegratorInTransitTx).toHaveBeenCalledTimes(1);
    expect(mocks.queryIntegratorRequestsTx).toHaveBeenCalledTimes(1);
    expect(mocks.queryHardwareProductsTx).toHaveBeenCalledTimes(1);
    expect(mocks.queryIntegratorRoutingTx).toHaveBeenCalledTimes(1);
    expect(mocks.queryIntegratorConsumersTx).toHaveBeenCalledTimes(1);
    expect(mocks.queryComodatoWithdrawalsTx).toHaveBeenCalledTimes(1);
    expect(mocks.queryIntegratorConsolidatedTx).toHaveBeenCalledTimes(1);
    expect(result.initialPage.totalCount).toBe(0);
  });

  it('rejeita papel sem acesso ao painel do integrador', async () => {
    await expect(
      loadIntegratorEquipmentPageData(buildSession('GESTOR'), { page: 1, pageSize: 50 }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
    expect(mocks.executeTenantTransaction).not.toHaveBeenCalled();
  });
});
