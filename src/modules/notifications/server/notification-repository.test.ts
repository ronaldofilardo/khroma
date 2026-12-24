import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import {
  countUnreadNotificationsInTx,
  listNotificationsPageInTx,
  listUserPreferencesInTx,
  markAllAvisosReadInTx,
  markNotificationReadInTx,
  upsertUserPreferenceInTx,
} from './notification-repository';

const mockTx = {
  notificationRecipient: { count: vi.fn(), findMany: vi.fn(), updateMany: vi.fn() },
  notificationPreference: { findMany: vi.fn(), upsert: vi.fn() },
} as unknown as TenantTransaction;

describe('notification-repository', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('conta pendências abertas e avisos não lidos', async () => {
    vi.mocked(mockTx.notificationRecipient.count).mockResolvedValueOnce(2).mockResolvedValueOnce(5);
    expect(await countUnreadNotificationsInTx(mockTx, 'u-1')).toEqual({
      pendingCount: 2,
      unreadAvisoCount: 5,
      totalCount: 7,
    });
  });

  it('pagina notificações com e sem cursor, categoria e filtro de espécie', async () => {
    const now = new Date('2026-12-01T12:00:00.000Z');
    const makeRow = (id: string, readAt: Date | null, resolvedAt: Date | null) => ({
      id,
      readAt,
      createdAt: now,
      notification: {
        id: `n-${id}`, kind: 'AVISO', category: 'SISTEMA', type: 'INFO',
        title: 'T', body: 'B', href: '/painel', groupCount: 1, resolvedAt,
      },
    });
    vi.mocked(mockTx.notificationRecipient.findMany).mockResolvedValueOnce([
      makeRow('r-1', now, now),
      makeRow('r-2', null, null),
    ] as never);

    const page = await listNotificationsPageInTx(mockTx, {
      userId: 'u-1', kind: 'AVISO', category: 'SISTEMA' as never, cursor: 'c-0', limit: 1, now,
    });
    expect(page.nextCursor).toBe('r-1');
    expect(page.entries).toHaveLength(1);
    expect(page.entries[0]?.readAt).toBe(now.toISOString());

    vi.mocked(mockTx.notificationRecipient.findMany).mockResolvedValueOnce([makeRow('r-3', null, null)] as never);
    const pendingPage = await listNotificationsPageInTx(mockTx, {
      userId: 'u-1', kind: 'PENDENCIA', limit: 5,
    });
    expect(pendingPage.nextCursor).toBeNull();
    expect(pendingPage.entries[0]?.resolvedAt).toBeNull();
  });

  it('marca leitura individual/global e gerencia preferências', async () => {
    vi.mocked(mockTx.notificationRecipient.updateMany).mockResolvedValue({ count: 3 });
    expect(await markNotificationReadInTx(mockTx, { userId: 'u-1', recipientId: 'r-1' })).toBe(3);
    expect(await markAllAvisosReadInTx(mockTx, 'u-1')).toBe(3);

    vi.mocked(mockTx.notificationPreference.findMany).mockResolvedValue([
      { notificationType: 'CHARGE_PAID', muted: true },
    ] as never);
    const prefs = await listUserPreferencesInTx(mockTx, 'u-1');
    expect(prefs.get('CHARGE_PAID' as never)).toBe(true);

    vi.mocked(mockTx.notificationPreference.upsert).mockResolvedValue({} as never);
    await upsertUserPreferenceInTx(mockTx, {
      userId: 'u-1', organizationId: 'org-1', notificationType: 'CHARGE_PAID' as never, muted: false,
    });
    expect(mockTx.notificationPreference.upsert).toHaveBeenCalledTimes(1);
  });
});
