import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from './route';
import { lookupCnpj } from '@/lib/lookup/cnpj-service';
import { authenticateRequest } from '@/server/authenticate';
import { consumePersistent } from '@/server/rate-limit-pg';
import { RateLimitUnavailableError } from '@/server/errors';

vi.mock('@/lib/lookup/cnpj-service', () => ({ lookupCnpj: vi.fn() }));
vi.mock('@/server/authenticate', () => ({ authenticateRequest: vi.fn() }));
vi.mock('@/server/rate-limit-pg', () => ({
  consumePersistent: vi.fn(),
}));
vi.mock('@/server/rate-limit', () => ({
  RATE_LIMITS: { global: { limit: 10, windowMs: 60_000 } },
}));

describe('GET /api/lookup/cnpj/[cnpj]', () => {
  beforeEach(() => {
    vi.mocked(authenticateRequest).mockResolvedValue({ userId: 'user-1' } as never);
    vi.mocked(consumePersistent).mockResolvedValue({ allowed: true } as never);
  });

  afterEach(() => vi.clearAllMocks());

  it('marca resposta de sucesso como no-store', async () => {
    vi.mocked(lookupCnpj).mockResolvedValue({ cnpj: '11222333000181' } as never);

    const response = await GET(new Request('http://localhost'), {
      params: Promise.resolve({ cnpj: '11222333000181' }),
    });

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
  });

  it('marca resposta de validação como no-store', async () => {
    const response = await GET(new Request('http://localhost'), {
      params: Promise.resolve({ cnpj: 'invalid' }),
    });

    expect(response.status).toBe(400);
    expect(response.headers.get('cache-control')).toBe('no-store');
  });

  it('responde 503 sem consultar CNPJ quando o rate limit persistente falha', async () => {
    vi.mocked(consumePersistent).mockRejectedValueOnce(new RateLimitUnavailableError());

    const response = await GET(new Request('http://localhost'), {
      params: Promise.resolve({ cnpj: '11222333000181' }),
    });

    expect(response.status).toBe(503);
    expect(lookupCnpj).not.toHaveBeenCalled();
    expect(response.headers.get('cache-control')).toBe('no-store');
  });
});
