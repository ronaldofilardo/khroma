import { beforeEach, describe, expect, it, vi } from 'vitest';
import { findSessionByTokenHash, revokeSessionByTokenHash, toSession } from './session-store';

const { authTx } = vi.hoisted(() => ({
  authTx: {
    session: { findFirst: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
  },
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeAuthTransaction: vi.fn((cb: (tx: typeof authTx) => unknown) => cb(authTx)),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe('session-store', () => {
  it('busca sessão ativa por hash do token', async () => {
    const expiresAt = new Date(Date.now() + 60_000);
    const row = {
      id: 'sess-1',
      expiresAt,
      createdAt: new Date(),
      user: { id: 'u-1', email: 'a@khroma.com', role: 'GESTOR' as const, organizationId: 'org-1' },
    };
    authTx.session.findFirst.mockResolvedValueOnce(row);
    authTx.session.update.mockResolvedValueOnce({ id: 'sess-1' });

    const found = await findSessionByTokenHash('hash-1');
    expect(found?.id).toBe('sess-1');
    expect(found?.expiresAt.getTime()).toBeGreaterThan(Date.now());
    expect(authTx.session.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'sess-1' },
      data: expect.objectContaining({ expiresAt: expect.any(Date) }),
    }));
  });

  it('não renova expiresAt quando touchSession é false', async () => {
    const expiresAt = new Date(Date.now() + 60_000);
    authTx.session.findFirst.mockResolvedValueOnce({
      id: 'sess-2',
      expiresAt,
      createdAt: new Date(),
      user: { id: 'u-1', email: 'a@khroma.com', role: 'GESTOR' as const, organizationId: 'org-1' },
    });

    const found = await findSessionByTokenHash('hash-2', { touchSession: false });
    expect(found?.expiresAt).toEqual(expiresAt);
    expect(authTx.session.update).not.toHaveBeenCalled();
  });

  it('não renova expiresAt quando sessão ainda está dentro da janela de throttle', async () => {
    const expiresAt = new Date(Date.now() + 29 * 60_000);
    authTx.session.findFirst.mockResolvedValueOnce({
      id: 'sess-3',
      expiresAt,
      createdAt: new Date(),
      user: { id: 'u-1', email: 'a@khroma.com', role: 'GESTOR' as const, organizationId: 'org-1' },
    });

    const found = await findSessionByTokenHash('hash-3');
    expect(found?.expiresAt).toEqual(expiresAt);
    expect(authTx.session.update).not.toHaveBeenCalled();
  });

  it('converte registro em Session com escopo derivado do papel', () => {
    const expiresAt = new Date('2026-12-25T00:00:00Z');
    const session = toSession({
      id: 'sess-1',
      expiresAt,
      user: { id: 'u-1', email: 'c@khroma.com', role: 'COORDENADOR', organizationId: 'org-1' },
    });
    expect(session.scope).toBe('COORDENADOR');
    expect(session.sessionId).toBe('sess-1');
  });

  it('revoga sessão e retorna booleano conforme contagem', async () => {
    authTx.session.updateMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });
    expect(await revokeSessionByTokenHash('hash-1')).toBe(true);
    expect(await revokeSessionByTokenHash('hash-2')).toBe(false);
  });
});
