import { createHmac } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const queryRawMock = vi.hoisted(() => vi.fn());
const consumeMock = vi.hoisted(() =>
  vi.fn(() => ({ allowed: true, remaining: 9, retryAfterSeconds: 0 })),
);
const errorMock = vi.hoisted(() => vi.fn());

vi.mock('@/lib/prisma', () => ({ prisma: { $queryRaw: queryRawMock } }));
vi.mock('@/lib/logger', () => ({ logger: { error: errorMock } }));
vi.mock('@/server/rate-limit', () => ({ consume: consumeMock }));

import { consumePersistent } from '@/server/rate-limit-pg';

describe('consumePersistent', () => {
  beforeEach(() => {
    vi.stubEnv('RATE_LIMIT_KEY_SECRET', 'stable-test-rate-limit-secret-32-bytes');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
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
    expect(queryRawMock.mock.calls[0]?.[1]).toBe(
      createHmac('sha256', 'stable-test-rate-limit-secret-32-bytes')
        .update('leads:ip:1.2.3.4')
        .digest('hex'),
    );
  });

  it('fails closed when the HMAC secret is missing', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('RATE_LIMIT_KEY_SECRET', '');

    await expect(
      consumePersistent({ key: 'login:ip:1.2.3.4', limit: 10, windowMs: 60_000 }),
    ).rejects.toMatchObject({ code: 'RATE_LIMIT_UNAVAILABLE', status: 503 });
    expect(errorMock).toHaveBeenCalledWith('rate_limit_key_secret_missing_or_weak');
    expect(queryRawMock).not.toHaveBeenCalled();
  });

  it('fails closed and logs a safe error when PostgreSQL fails', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    queryRawMock.mockRejectedValueOnce(new Error('db unavailable'));

    await expect(
      consumePersistent({ key: 'login:ip:1.2.3.4', limit: 10, windowMs: 60_000 }),
    ).rejects.toMatchObject({ code: 'RATE_LIMIT_UNAVAILABLE', status: 503 });

    expect(errorMock).toHaveBeenCalledWith('rate_limit_store_unavailable', {
      errorName: 'Error',
    });
    expect(consumeMock).not.toHaveBeenCalled();
  });

  it('fails closed when the database returns no atomic result', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    queryRawMock.mockResolvedValueOnce([]);

    await expect(
      consumePersistent({ key: 'login:ip:1.2.3.4', limit: 10, windowMs: 60_000 }),
    ).rejects.toMatchObject({ code: 'RATE_LIMIT_UNAVAILABLE', status: 503 });
    expect(errorMock).toHaveBeenCalledWith('rate_limit_store_invalid_result');
    expect(consumeMock).not.toHaveBeenCalled();
  });

  it('uses the same PostgreSQL bucket when two simulated instances consume concurrently', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    queryRawMock
      .mockResolvedValueOnce([{ allowed: true, remaining: 0, retry_after_seconds: 0 }])
      .mockResolvedValueOnce([{ allowed: false, remaining: 0, retry_after_seconds: 60 }]);
    const rule = { key: 'login:ip:203.0.113.1', limit: 1, windowMs: 60_000 };

    const results = await Promise.all([consumePersistent(rule), consumePersistent(rule)]);

    expect(results.filter((result) => result.allowed)).toHaveLength(1);
    expect(queryRawMock).toHaveBeenCalledTimes(2);
    expect(consumeMock).not.toHaveBeenCalled();
  });
});
