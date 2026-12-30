import { afterEach, describe, expect, it, vi } from 'vitest';
import { POST } from './route';

const mocks = vi.hoisted(() => ({
  getCookie: vi.fn(),
  revokeSessionByTokenHash: vi.fn(),
}));

vi.mock('next/headers', () => ({
  cookies: vi.fn(async () => ({ get: mocks.getCookie })),
}));

vi.mock('@/server/session-store', () => ({
  revokeSessionByTokenHash: mocks.revokeSessionByTokenHash,
}));

describe('POST /api/auth/logout', () => {
  afterEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  it('confirma logout após revogação e limpa o cookie', async () => {
    mocks.getCookie.mockReturnValue({ value: 'session-token' });
    mocks.revokeSessionByTokenHash.mockResolvedValue(true);

    const response = await POST(new Request('http://localhost/api/auth/logout'));

    expect(response.status).toBe(200);
    expect(mocks.revokeSessionByTokenHash).toHaveBeenCalledOnce();
    expect(response.headers.get('set-cookie')).toContain('Max-Age=0');
    expect(response.headers.get('cache-control')).toBe('no-store');
  });

  it('retorna erro sem limpar o cookie quando a revogação falha', async () => {
    const secretError = 'upstream error containing private details';
    mocks.getCookie.mockReturnValue({ value: 'session-token' });
    mocks.revokeSessionByTokenHash.mockRejectedValue(new Error(secretError));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});

    const response = await POST(new Request('http://localhost/api/auth/logout'));
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body.success).toBe(false);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('set-cookie')).toBeNull();
    expect(log.mock.calls.flat().join(' ')).not.toContain(secretError);
  });

  it('trata sessão ausente como logout idempotente', async () => {
    mocks.getCookie.mockReturnValue(undefined);

    const response = await POST(new Request('http://localhost/api/auth/logout'));

    expect(response.status).toBe(200);
    expect(mocks.revokeSessionByTokenHash).not.toHaveBeenCalled();
    expect(response.headers.get('set-cookie')).toContain('Max-Age=0');
  });
});
