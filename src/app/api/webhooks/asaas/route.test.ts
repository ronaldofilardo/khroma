import { afterEach, describe, expect, it, vi } from 'vitest';
import { RateLimitUnavailableError } from '@/server/errors';
import { consumePersistent } from '@/server/rate-limit-pg';
import { applyAsaasEvent } from '@/modules/billing/server/asaas-webhook-service';
import { POST } from './route';

vi.mock('@/server/rate-limit-pg', () => ({ consumePersistent: vi.fn() }));
vi.mock('@/modules/billing/server/asaas-webhook-service', () => ({ applyAsaasEvent: vi.fn() }));
vi.mock('@/modules/billing/server/asaas-webhook-auth', () => ({
  isAsaasWebhookAuthorized: vi.fn(),
}));

describe('POST /api/webhooks/asaas', () => {
  afterEach(() => vi.clearAllMocks());

  it('responde 503 sem processar o webhook se o rate limit persistente falhar', async () => {
    vi.mocked(consumePersistent).mockRejectedValueOnce(new RateLimitUnavailableError());

    const response = await POST(
      new Request('http://localhost/api/webhooks/asaas', {
        method: 'POST',
        body: JSON.stringify({ event: 'PAYMENT_CONFIRMED' }),
      }),
    );

    expect(response.status).toBe(503);
    expect((await response.json()).error.code).toBe('RATE_LIMIT_UNAVAILABLE');
    expect(applyAsaasEvent).not.toHaveBeenCalled();
  });
});
