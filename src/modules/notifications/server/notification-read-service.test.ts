import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ForbiddenError, ValidationError } from '@/server/errors';
import { assertAuthorized } from '@/server/authorize';
import { scopeFromRole, type Session } from '@/server/session';

const mocks = vi.hoisted(() => {
  const tx = {
    notificationRecipient: { count: vi.fn(), findMany: vi.fn(), updateMany: vi.fn() },
    notificationPreference: { findMany: vi.fn(), upsert: vi.fn() },
  };
  return {
    tx,
    executeTenantTransaction: vi.fn(
      async (session: Session, permission: string, callback: (txArg: unknown) => Promise<unknown>) => {
        assertAuthorized(session, permission as Parameters<typeof assertAuthorized>[1]);
        return callback(tx);
      },
    ),
  };
});

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: mocks.executeTenantTransaction,
}));

import {
  getNotificationCounts,
  listMyNotifications,
  markMyNotificationRead,
  toggleMyNotificationPreference,
} from './notification-read-service';

function buildSession(role: Session['role'], userId = '11111111-1111-4111-8111-111111111111'): Session {
  return {
    sessionId: 'sess-1',
    userId,
    organizationId: '22222222-2222-4222-8222-222222222222',
    role,
    scope: scopeFromRole(role),
    email: 'user@khroma.test',
    expiresAt: new Date('2027-01-01T00:00:00Z'),
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('notification-read-service', () => {
  it('bloqueia ESTOQUISTA com ForbiddenError em leitura de contagem', async () => {
    await expect(getNotificationCounts(buildSession('ESTOQUISTA'))).rejects.toBeInstanceOf(ForbiddenError);
    expect(mocks.tx.notificationRecipient.count).not.toHaveBeenCalled();
  });

  it('rejeita silenciar uma PENDENCIA com ValidationError', async () => {
    await expect(
      toggleMyNotificationPreference(buildSession('INTEGRADOR'), {
        type: 'CLOSING_REPORT_EMITTED',
        muted: true,
      }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(mocks.tx.notificationPreference.upsert).not.toHaveBeenCalled();
  });

  it('permite silenciar um AVISO gravando userId e organizationId da sessão', async () => {
    const session = buildSession('INTEGRADOR');
    await toggleMyNotificationPreference(session, { type: 'PAYMENT_CONFIRMED', muted: true });
    expect(mocks.tx.notificationPreference.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({ userId: session.userId, organizationId: session.organizationId, muted: true }),
      }),
    );
  });

  it('filtra markMyNotificationRead exclusivamente pelo userId da sessão (anti-IDOR)', async () => {
    const session = buildSession('GESTOR');
    const recipientId = '33333333-3333-4333-8333-333333333333';
    mocks.tx.notificationRecipient.updateMany.mockResolvedValueOnce({ count: 0 });
    await markMyNotificationRead(session, { recipientId });
    expect(mocks.tx.notificationRecipient.updateMany).toHaveBeenCalledWith({
      where: { id: recipientId, userId: session.userId, readAt: null },
      data: { readAt: expect.any(Date) },
    });
  });

  it('mantém contagem constante de 1 consulta em listMyNotifications (R-50)', async () => {
    mocks.tx.notificationRecipient.findMany.mockResolvedValueOnce([]);
    const result = await listMyNotifications(buildSession('SUPORTE'), { kind: 'PENDENCIA', limit: 30 });
    expect(result).toEqual({ entries: [], nextCursor: null });
    expect(mocks.tx.notificationRecipient.findMany).toHaveBeenCalledTimes(1);
  });
});
