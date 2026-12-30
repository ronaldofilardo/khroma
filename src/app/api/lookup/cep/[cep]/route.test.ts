import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from './route';
import { lookupCep } from '@/lib/lookup/cep-service';
import { authenticateRequest } from '@/server/authenticate';
import { consumePersistent } from '@/server/rate-limit-pg';
import { RateLimitUnavailableError } from '@/server/errors';

vi.mock('@/lib/lookup/cep-service', () => ({ lookupCep: vi.fn() }));
vi.mock('@/server/authenticate', () => ({ authenticateRequest: vi.fn() }));
vi.mock('@/server/rate-limit-pg', () => ({
  consumePersistent: vi.fn(),
}));
vi.mock('@/server/rate-limit', () => ({
  RATE_LIMITS: { global: { limit: 10, windowMs: 60_000 } },
}));

describe('GET /api/lookup/cep/[cep]', () => {
  beforeEach(() => {
    vi.mocked(authenticateRequest).mockResolvedValue({ userId: 'user-1' } as never);
    vi.mocked(consumePersistent).mockResolvedValue({ allowed: true } as never);
  });

  afterEach(() => vi.clearAllMocks());

  it('marca resposta de sucesso como no-store', async () => {
    vi.mocked(lookupCep).mockResolvedValue({ cep: '01001000' } as never);

    const response = await GET(new Request('http://localhost'), {
      params: Promise.resolve({ cep: '01001000' }),
    });

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
  });

  it('marca resposta de validação como no-store', async () => {
    const response = await GET(new Request('http://localhost'), {
      params: Promise.resolve({ cep: 'invalid' }),
    });

    expect(response.status).toBe(400);
    expect(response.headers.get('cache-control')).toBe('no-store');
  });

  it('responde 503 sem consultar CEP quando o rate limit persistente falha', async () => {
    vi.mocked(consumePersistent).mockRejectedValueOnce(new RateLimitUnavailableError());

    const response = await GET(new Request('http://localhost'), {
      params: Promise.resolve({ cep: '01001000' }),
    });

    expect(response.status).toBe(503);
    expect(lookupCep).not.toHaveBeenCalled();
    expect(response.headers.get('cache-control')).toBe('no-store');
  });
});
