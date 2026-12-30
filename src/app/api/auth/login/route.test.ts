import { afterEach, describe, expect, it, vi } from 'vitest';
import { POST } from './route';
import { RateLimitUnavailableError } from '@/server/errors';

const mocks = vi.hoisted(() => ({
  loginWithPassword: vi.fn(),
  readClientIp: vi.fn(),
}));

vi.mock('@/modules/auth/server/login-action', () => ({
  loginWithPassword: mocks.loginWithPassword,
  readClientIp: mocks.readClientIp,
}));

describe('POST /api/auth/login', () => {
  afterEach(() => vi.clearAllMocks());

  it('marca a resposta autenticada como no-store', async () => {
    mocks.readClientIp.mockResolvedValue('127.0.0.1');
    mocks.loginWithPassword.mockResolvedValue({
      session: {
        userId: 'user-1',
        email: 'user@example.com',
        role: 'GESTOR',
        organizationId: 'org-1',
      },
      token: 'session-token',
      maxAgeSeconds: 1800,
    });

    const response = await POST(
      new Request('http://localhost/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: 'user@example.com', password: 'strong-password' }),
      }),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('set-cookie')).toContain('session-token');
  });

  it('falha fechado sem emitir cookie quando o rate limit persistente está indisponível', async () => {
    mocks.readClientIp.mockResolvedValue('127.0.0.1');
    mocks.loginWithPassword.mockRejectedValueOnce(new RateLimitUnavailableError());

    const response = await POST(
      new Request('http://localhost/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: 'user@example.com', password: 'strong-password' }),
      }),
    );

    expect(response.status).toBe(503);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('set-cookie')).toBeNull();
  });
});
