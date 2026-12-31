import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';

const mocks = vi.hoisted(() => ({
  authenticate: vi.fn(),
  queryReceived: vi.fn(),
  querySent: vi.fn(),
  queryStock: vi.fn(),
  findOrg: vi.fn(),
}));

vi.mock('@/server/authenticate', () => ({ authenticateRequest: mocks.authenticate }));
vi.mock('@/server/authorize', () => ({ assertAuthorized: vi.fn() }));
vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(
    async (_session: Session, _perm: string, callback: (tx: unknown) => Promise<unknown>) =>
      callback({ organization: { findUnique: mocks.findOrg } }),
  ),
}));
vi.mock('@/lib/error-translator', () => ({
  translateErrorMessage: (err: unknown) => (err instanceof Error ? err.message : 'erro'),
}));
vi.mock('./distributor-distribution-tab-repository', () => ({
  queryDistributorReceivedTabTx: mocks.queryReceived,
  queryDistributorSentRequestsTx: mocks.querySent,
  queryDistributorOperationalStockTx: mocks.queryStock,
}));

import {
  listDistributorOperationalStockAction,
  listDistributorReceivedTabAction,
  listDistributorSentTabAction,
} from './distributor-distribution-tab-action';

describe('distributor-distribution-tab-action', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.authenticate.mockResolvedValue({ userId: 'u-1', organizationId: 'org-1', role: 'GESTOR' });
    mocks.findOrg.mockResolvedValue({ isDistributor: true });
    mocks.queryReceived.mockResolvedValue({ receivedRequests: [] });
    mocks.querySent.mockResolvedValue([]);
    mocks.queryStock.mockResolvedValue([]);
  });

  it('valida paginação e executa as 3 ações com sucesso', async () => {
    expect((await listDistributorReceivedTabAction({ page: 0 })).ok).toBe(false);
    expect((await listDistributorReceivedTabAction()).ok).toBe(true);

    expect((await listDistributorSentTabAction({ pageSize: 200 })).ok).toBe(false);
    expect((await listDistributorSentTabAction()).ok).toBe(true);

    expect((await listDistributorOperationalStockAction()).ok).toBe(true);
  });

  it('traduz exceções em todas as ações', async () => {
    mocks.authenticate.mockRejectedValueOnce(new Error('e1'));
    expect(await listDistributorReceivedTabAction()).toEqual({ ok: false, message: 'e1' });
    mocks.authenticate.mockRejectedValueOnce(new Error('e2'));
    expect(await listDistributorSentTabAction()).toEqual({ ok: false, message: 'e2' });
    mocks.authenticate.mockRejectedValueOnce(new Error('e3'));
    expect(await listDistributorOperationalStockAction()).toEqual({ ok: false, message: 'e3' });
  });

  it('bloqueia gestor não-distribuidor', async () => {
    mocks.findOrg.mockResolvedValueOnce({ isDistributor: false });
    expect((await listDistributorSentTabAction()).ok).toBe(false);
  });
});
