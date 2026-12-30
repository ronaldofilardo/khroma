import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { GET } from './route';
import { executeSystemTransaction } from '@/server/tenant-transaction';
import { verifyRealEntitlement } from '@/modules/equipment/server/entitlement-verify-service';
import { consumePersistent } from '@/server/rate-limit-pg';
import { RateLimitUnavailableError } from '@/server/errors';

vi.mock('@/server/rate-limit', () => ({
  RATE_LIMITS: { global: { limit: 100, windowMs: 60_000 } },
}));
vi.mock('@/server/rate-limit-pg', () => ({
  consumePersistent: vi.fn(),
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeSystemTransaction: vi.fn((cb: (tx: unknown) => Promise<unknown>) => cb({})),
}));

vi.mock('@/modules/equipment/server/entitlement-verify-service', () => ({
  verifyRealEntitlement: vi.fn(),
}));

describe('GET /api/v1/entitlements/verify', () => {
  const originalToken = process.env.XEQMATE_API_TOKEN;

  beforeEach(() => {
    vi.mocked(consumePersistent).mockResolvedValue({ allowed: true } as never);
  });

  afterEach(() => {
    process.env.XEQMATE_API_TOKEN = originalToken;
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  it('retorna 401 quando x-xeqmate-token é ausente ou inválido', async () => {
    process.env.XEQMATE_API_TOKEN = 'secret-token';
    const res = await GET(new Request('http://localhost/api/v1/entitlements/verify?serial=SN-1'));
    expect(res.status).toBe(401);
  });

  it('retorna 400 quando nem serial nem contractItemId são informados', async () => {
    process.env.XEQMATE_API_TOKEN = 'secret-token';
    const res = await GET(
      new Request('http://localhost/api/v1/entitlements/verify', {
        headers: { 'x-xeqmate-token': 'secret-token' },
      }),
    );
    expect(res.status).toBe(400);
  });

  it('retorna 200 com envelope assinado quando autorizado e parâmetro válido', async () => {
    process.env.XEQMATE_API_TOKEN = 'secret-token';
    vi.mocked(verifyRealEntitlement).mockResolvedValue({
      signal: { authorized: true, status: 'ACTIVE' },
      envelope: { partner: 'XEQMATE' },
      metadata: { productCode: 'KME-0202' },
    } as never);

    const res = await GET(
      new Request('http://localhost/api/v1/entitlements/verify?serial=SN-1', {
        headers: { 'x-xeqmate-token': 'secret-token' },
      }),
    );
    expect(res.status).toBe(200);
    expect(executeSystemTransaction).toHaveBeenCalledTimes(1);
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('não registra a mensagem de exceção no log', async () => {
    process.env.XEQMATE_API_TOKEN = 'secret-token';
    vi.mocked(executeSystemTransaction).mockRejectedValue(new Error('sensitive upstream response'));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});

    const res = await GET(
      new Request('http://localhost/api/v1/entitlements/verify?serial=SN-1', {
        headers: { 'x-xeqmate-token': 'secret-token' },
      }),
    );

    expect(res.status).toBe(500);
    expect(log.mock.calls.flat().join(' ')).not.toContain('sensitive upstream response');
  });

  it('responde 503 sem executar a verificação quando o rate limit persistente falha', async () => {
    process.env.XEQMATE_API_TOKEN = 'secret-token';
    vi.mocked(consumePersistent).mockRejectedValueOnce(new RateLimitUnavailableError());

    const res = await GET(
      new Request('http://localhost/api/v1/entitlements/verify?serial=SN-1', {
        headers: { 'x-xeqmate-token': 'secret-token' },
      }),
    );

    expect(res.status).toBe(503);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(executeSystemTransaction).not.toHaveBeenCalled();
  });
});
