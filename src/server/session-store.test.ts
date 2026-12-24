import { describe, expect, it, vi } from 'vitest';
import { findSessionByTokenHash, revokeSessionByTokenHash, toSession } from './session-store';

const { authTx } = vi.hoisted(() => ({
  authTx: {
    session: { findFirst: vi.fn(), updateMany: vi.fn() },
  },
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeAuthTransaction: vi.fn((cb: (tx: typeof authTx) => unknown) => cb(authTx)),
}));

describe('session-store', () => {
  it('busca sessão ativa por hash do token', async () => {
    const expiresAt = new Date('2026-12-25T00:00:00Z');
    const row = { id: 'sess-1', expiresAt, user: { id: 'u-1', email: 'a@khroma.com', role: 'GESTOR' as const, organizationId: 'org-1' } };
    authTx.session.findFirst.mockResolvedValueOnce(row);

    const found = await findSessionByTokenHash('hash-1');
    expect(found).toEqual(row);
  });

  it('converte registro em Session com escopo derivado do papel', () => {
    const expiresAt = new Date('2026-12-25T00:00:00Z');
    const session = toSession({
      id: 'sess-1',
      expiresAt,
      user: { id: 'u-1', email: 'c@khroma.com', role: 'COORDENADOR', organizationId: 'org-1' },
    });
    expect(session.scope).toBe('GESTOR');
    expect(session.sessionId).toBe('sess-1');
  });

  it('revoga sessão e retorna booleano conforme contagem', async () => {
    authTx.session.updateMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });
    expect(await revokeSessionByTokenHash('hash-1')).toBe(true);
    expect(await revokeSessionByTokenHash('hash-2')).toBe(false);
  });
});
