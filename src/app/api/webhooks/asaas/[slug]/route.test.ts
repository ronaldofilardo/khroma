import { afterEach, describe, expect, it, vi } from 'vitest';
import { RateLimitUnavailableError } from '@/server/errors';
import { consumePersistent } from '@/server/rate-limit-pg';
import { processIntegratorAsaasWebhook } from '@/modules/billing/server/integrator-asaas-webhook-service';
import { POST } from './route';

vi.mock('@/server/rate-limit-pg', () => ({ consumePersistent: vi.fn() }));
vi.mock('@/modules/billing/server/integrator-asaas-webhook-service', () => ({
  processIntegratorAsaasWebhook: vi.fn(),
}));

describe('POST /api/webhooks/asaas/[slug]', () => {
  afterEach(() => vi.clearAllMocks());

  it('responde 503 sem processar o webhook se o rate limit persistente falhar', async () => {
    vi.mocked(consumePersistent).mockRejectedValueOnce(new RateLimitUnavailableError());

    const response = await POST(
      new Request('http://localhost/api/webhooks/asaas/valid-slug-0123456789', {
        method: 'POST',
        body: JSON.stringify({ event: 'PAYMENT_CONFIRMED' }),
      }),
      { params: Promise.resolve({ slug: 'valid-slug-0123456789' }) },
    );

    expect(response.status).toBe(503);
    expect((await response.json()).error.code).toBe('RATE_LIMIT_UNAVAILABLE');
    expect(processIntegratorAsaasWebhook).not.toHaveBeenCalled();
  });
});
