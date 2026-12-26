import { afterEach, describe, expect, it, vi } from 'vitest';

const queryRawMock = vi.hoisted(() => vi.fn());
const consumeMock = vi.hoisted(() =>
  vi.fn(() => ({ allowed: true, remaining: 9, retryAfterSeconds: 0 })),
);
const warnMock = vi.hoisted(() => vi.fn());

vi.mock('@/lib/prisma', () => ({ prisma: { $queryRaw: queryRawMock } }));
vi.mock('@/lib/logger', () => ({ logger: { warn: warnMock } }));
vi.mock('@/server/rate-limit', () => ({ consume: consumeMock }));

import { consumePersistent } from '@/server/rate-limit-pg';

describe('consumePersistent', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('uses in-memory limiter in test environment without hitting database', async () => {
    vi.stubEnv('NODE_ENV', 'test');

    const result = await consumePersistent({ key: 'login:ip:127.0.0.1', limit: 10, windowMs: 60_000 });

    expect(result.allowed).toBe(true);
    expect(consumeMock).toHaveBeenCalledTimes(1);
    expect(queryRawMock).not.toHaveBeenCalled();
  });

  it('reads atomic bucket outcome from PostgreSQL outside test env', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    queryRawMock.mockResolvedValueOnce([
      { allowed: false, remaining: 0, retry_after_seconds: 42 },
    ]);

    const result = await consumePersistent({ key: 'leads:ip:1.2.3.4', limit: 10, windowMs: 60_000 });

    expect(result).toEqual({ allowed: false, remaining: 0, retryAfterSeconds: 42 });
    expect(queryRawMock).toHaveBeenCalledTimes(1);
  });

  it('falls back to in-memory limiter and logs warning when PostgreSQL fails', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    queryRawMock.mockRejectedValueOnce(new Error('db unavailable'));

    const result = await consumePersistent({ key: 'login:ip:1.2.3.4', limit: 10, windowMs: 60_000 });

    expect(result.allowed).toBe(true);
    expect(warnMock).toHaveBeenCalledTimes(1);
    expect(consumeMock).toHaveBeenCalledTimes(1);
  });
});
