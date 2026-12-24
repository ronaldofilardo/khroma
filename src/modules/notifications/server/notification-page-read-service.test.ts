import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';

const mocks = vi.hoisted(() => ({
  tx: { tag: 'tx-1' },
  execTx: vi.fn((_session, _perm, callback: (tx: unknown) => unknown) => callback(mocks.tx)),
  countUnread: vi.fn(),
  listPage: vi.fn(),
  listPrefs: vi.fn(),
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: mocks.execTx,
}));

vi.mock('./notification-repository', () => ({
  countUnreadNotificationsInTx: mocks.countUnread,
  listNotificationsPageInTx: mocks.listPage,
  listUserPreferencesInTx: mocks.listPrefs,
}));

import { loadNotificationsPageData } from './notification-page-read-service';

const SESSION: Session = {
  sessionId: 'sess-1',
  userId: 'user-1',
  organizationId: 'org-1',
  role: 'SUPORTE',
  scope: 'SUPORTE',
  email: 'suporte@khroma.com',
  expiresAt: new Date('2027-01-01T00:00:00.000Z'),
};

describe('loadNotificationsPageData', () => {
  it('carrega contadores, pagina e preferencias em uma unica transacao', async () => {
    mocks.countUnread.mockResolvedValueOnce({ pendingCount: 2, unreadAvisoCount: 1, totalCount: 3 });
    mocks.listPage.mockResolvedValueOnce({ entries: [], nextCursor: null });
    mocks.listPrefs.mockResolvedValueOnce(new Map());

    const result = await loadNotificationsPageData(SESSION, { kind: 'PENDENCIA', limit: 30 });

    expect(mocks.execTx).toHaveBeenCalledTimes(1);
    expect(result.counts.totalCount).toBe(3);
    expect(result.page.entries).toEqual([]);
  });

  it('rejeita filtros invalidos antes de abrir transacao', async () => {
    mocks.execTx.mockClear();

    await expect(loadNotificationsPageData(SESSION, { limit: 500 })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
    expect(mocks.execTx).not.toHaveBeenCalled();
  });
});
