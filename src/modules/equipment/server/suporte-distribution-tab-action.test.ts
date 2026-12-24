import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';

const mocks = vi.hoisted(() => ({
  authenticate: vi.fn(),
  queryBatches: vi.fn(),
  querySerials: vi.fn(),
  queryDispatchTab: vi.fn(),
}));

vi.mock('@/server/authenticate', () => ({ authenticateRequest: mocks.authenticate }));
vi.mock('@/server/authorize', () => ({ assertAuthorized: vi.fn() }));
vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(
    async (_session: Session, _perm: string, callback: (tx: unknown) => Promise<unknown>) => callback({}),
  ),
}));
vi.mock('@/lib/error-translator', () => ({
  translateErrorMessage: (err: unknown) => (err instanceof Error ? err.message : 'erro'),
}));
vi.mock('./suporte-distribution-tab-repository', () => ({
  queryBatchesPaginatedTx: mocks.queryBatches,
  queryBatchSerialsTx: mocks.querySerials,
  querySuporteDispatchTabTx: mocks.queryDispatchTab,
}));

import {
  listBatchSerialsAction,
  listSuporteBatchesAction,
  listSuporteDispatchTabAction,
} from './suporte-distribution-tab-action';

const batchUuid = '11111111-1111-4111-8111-111111111111';

describe('suporte-distribution-tab-action', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.authenticate.mockResolvedValue({ userId: 'u-1', role: 'SUPORTE' });
    mocks.queryBatches.mockResolvedValue({ items: [] });
    mocks.querySerials.mockResolvedValue([]);
    mocks.queryDispatchTab.mockResolvedValue({ requests: [] });
  });

  it('valida parâmetros e retorna dados nas 3 ações', async () => {
    expect((await listSuporteBatchesAction({ page: 0 })).ok).toBe(false);
    expect((await listSuporteBatchesAction()).ok).toBe(true);

    expect((await listBatchSerialsAction('bad')).ok).toBe(false);
    expect((await listBatchSerialsAction(batchUuid)).ok).toBe(true);

    expect((await listSuporteDispatchTabAction({ pageSize: 500 })).ok).toBe(false);
    expect((await listSuporteDispatchTabAction()).ok).toBe(true);
  });

  it('trata exceções com translateErrorMessage', async () => {
    mocks.authenticate.mockRejectedValueOnce(new Error('sem sessao'));
    expect(await listSuporteBatchesAction()).toEqual({ ok: false, message: 'sem sessao' });

    mocks.authenticate.mockRejectedValueOnce(new Error('negado'));
    expect(await listBatchSerialsAction(batchUuid)).toEqual({ ok: false, message: 'negado' });

    mocks.authenticate.mockRejectedValueOnce(new Error('falhou'));
    expect(await listSuporteDispatchTabAction()).toEqual({ ok: false, message: 'falhou' });
  });
});
