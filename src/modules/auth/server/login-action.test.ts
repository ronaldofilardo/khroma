import { describe, expect, it, vi } from 'vitest';
import { loginWithPassword, readClientIp } from './login-action';
import { SESSION_ABSOLUTE_TTL_MS } from '@/server/session-token';

const consumePersistentMock = vi.hoisted(() => vi.fn());
const authMock = vi.hoisted(() => vi.fn());
const headersMock = vi.hoisted(() => vi.fn());

vi.mock('next/headers', () => ({ headers: headersMock }));
vi.mock('@/server/rate-limit', () => ({
  RATE_LIMITS: { login: { limit: 10, windowMs: 60_000 } },
}));
vi.mock('@/server/rate-limit-pg', () => ({
  consumePersistent: consumePersistentMock,
}));
vi.mock('@/server/tenant-transaction', () => ({
  executeAuthTransaction: vi.fn((cb: (tx: unknown) => unknown) => cb({})),
}));
vi.mock('./login-attempt-service', () => ({ authenticateUser: authMock }));
vi.mock('@/lib/logger', () => ({
  createCorrelationId: vi.fn().mockReturnValue('corr-1'),
  logger: { info: vi.fn() },
}));

describe('login-action', () => {
  it('rejeita payload inválido com VALIDATION_ERROR', async () => {
    consumePersistentMock.mockResolvedValueOnce({ allowed: true });
    await expect(loginWithPassword({ email: 'bad', password: '' }, '1.2.3.4', null)).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
    expect(consumePersistentMock).toHaveBeenCalledTimes(1);
  });

  it('propaga indisponibilidade do limitador persistente', async () => {
    consumePersistentMock.mockRejectedValueOnce({ code: 'RATE_LIMIT_UNAVAILABLE', status: 503 });
    await expect(loginWithPassword({}, '1.2.3.4', null)).rejects.toMatchObject({
      code: 'RATE_LIMIT_UNAVAILABLE',
      status: 503,
    });
    expect(authMock).not.toHaveBeenCalled();
  });

  it('rejeita quando rate limit bloqueia', async () => {
    consumePersistentMock.mockResolvedValueOnce({ allowed: false, retryAfterSeconds: 30 });
    await expect(
      loginWithPassword({ email: 'a@khroma.com', password: 'password123' }, '1.2.3.4', null),
    ).rejects.toMatchObject({ code: 'RATE_LIMITED' });
  });

  it.each([
    [{ kind: 'LOCKED', retryAfterSeconds: 60 }, 'FORBIDDEN'],
    [{ kind: 'DENIED' }, 'UNAUTHORIZED'],
  ])('traduz resultado %o em erro %s', async (outcome, expectedCode) => {
    consumePersistentMock.mockResolvedValueOnce({ allowed: true });
    authMock.mockResolvedValueOnce(outcome);
    await expect(
      loginWithPassword({ email: 'a@khroma.com', password: 'password123' }, '1.2.3.4', null),
    ).rejects.toMatchObject({ code: expectedCode });
  });

  it('retorna token e sessão quando GRANTED', async () => {
    const expiresAt = new Date(Date.now() + 60_000);
    consumePersistentMock.mockResolvedValueOnce({ allowed: true });
    authMock.mockResolvedValueOnce({
      kind: 'GRANTED',
      token: 'tok-ok',
      record: { id: 's-1', expiresAt, user: { id: 'u-1', email: 'a@khroma.com', role: 'SUPORTE', organizationId: 'o-1' } },
    });
    const result = await loginWithPassword({ email: 'a@khroma.com', password: 'password123' }, '1.2.3.4', 'UA');
    expect(result.token).toBe('tok-ok');
    expect(result.session.userId).toBe('u-1');
    expect(result.maxAgeSeconds).toBe(SESSION_ABSOLUTE_TTL_MS / 1000);
  });

  it('readClientIp retorna IP confiável ou unknown', async () => {
    headersMock.mockResolvedValueOnce(new Headers({ 'x-real-ip': '203.0.113.9' }));
    expect(await readClientIp()).toBe('203.0.113.9');
    headersMock.mockResolvedValueOnce(new Headers());
    expect(await readClientIp()).toBe('unknown');
  });
});
