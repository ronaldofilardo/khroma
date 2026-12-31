import { describe, expect, it, vi } from 'vitest';
import { authenticateRequest, tryAuthenticateRequest } from './authenticate';

const cookiesMock = vi.hoisted(() => vi.fn());
const findSessionMock = vi.hoisted(() => vi.fn());

vi.mock('next/headers', () => ({ cookies: cookiesMock }));
vi.mock('@/server/session-store', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/server/session-store')>();
  return { ...original, findSessionByTokenHash: findSessionMock };
});
vi.mock('@/lib/logger', () => ({ logger: { debug: vi.fn() } }));

describe('authenticate', () => {
  it('rejeita quando cookie está ausente ou vazio', async () => {
    cookiesMock.mockResolvedValueOnce({ get: () => undefined });
    await expect(authenticateRequest()).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    cookiesMock.mockResolvedValueOnce({ get: () => ({ value: '' }) });
    await expect(authenticateRequest()).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
  });

  it('rejeita quando sessão não existe no banco', async () => {
    cookiesMock.mockResolvedValueOnce({ get: () => ({ value: 'tok-abc' }) });
    findSessionMock.mockResolvedValueOnce(null);
    await expect(authenticateRequest()).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
  });

  it('retorna Session válida quando token é aceito', async () => {
    const expiresAt = new Date('2026-12-25T00:00:00Z');
    cookiesMock.mockResolvedValueOnce({ get: () => ({ value: 'tok-abc' }) });
    findSessionMock.mockResolvedValueOnce({
      id: 'sess-1', expiresAt, user: { id: 'u-1', email: 'a@khroma.com', role: 'SUPORTE', organizationId: 'o-1' },
    });
    const session = await authenticateRequest();
    expect(session.sessionId).toBe('sess-1');
  });

  it('repassa touchSession false para findSessionByTokenHash', async () => {
    const expiresAt = new Date('2026-12-25T00:00:00Z');
    cookiesMock.mockResolvedValueOnce({ get: () => ({ value: 'tok-passive' }) });
    findSessionMock.mockResolvedValueOnce({
      id: 'sess-2', expiresAt, user: { id: 'u-1', email: 'a@khroma.com', role: 'SUPORTE', organizationId: 'o-1' },
    });
    await authenticateRequest({ touchSession: false });
    expect(findSessionMock).toHaveBeenCalledWith(expect.any(String), { touchSession: false });
  });

  it('tryAuthenticateRequest retorna null em UNAUTHORIZED e propaga erro inesperado', async () => {
    cookiesMock.mockResolvedValueOnce({ get: () => undefined });
    expect(await tryAuthenticateRequest()).toBeNull();
    cookiesMock.mockRejectedValueOnce(new Error('boom'));
    await expect(tryAuthenticateRequest()).rejects.toThrow('boom');
  });
});
