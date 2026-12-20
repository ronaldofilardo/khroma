import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AsaasApiError,
  asaasRequest,
  resolveAsaasBaseUrl,
  resolveWebhookPublicUrl,
} from './integrator-asaas-http';

const originalAppUrl = process.env.APP_URL;
const originalVercelUrl = process.env.VERCEL_URL;

afterEach(() => {
  process.env.APP_URL = originalAppUrl;
  process.env.VERCEL_URL = originalVercelUrl;
  vi.unstubAllGlobals();
});

describe('integrator-asaas-http', () => {
  it('resolve baseUrl correta para PRODUCTION e SANDBOX (sem /api/)', () => {
    expect(resolveAsaasBaseUrl('PRODUCTION')).toBe('https://api.asaas.com/v3');
    expect(resolveAsaasBaseUrl('SANDBOX')).toBe('https://api-sandbox.asaas.com/v3');
  });

  it('resolveWebhookPublicUrl usa APP_URL sem barra final', () => {
    process.env.APP_URL = 'https://app.khroma.com.br/';
    expect(resolveWebhookPublicUrl('slug123')).toBe(
      'https://app.khroma.com.br/api/webhooks/asaas/slug123',
    );
  });

  it('resolveWebhookPublicUrl usa fallback VERCEL_URL quando APP_URL está vazia', () => {
    process.env.APP_URL = '';
    process.env.VERCEL_URL = 'khroma-preview.vercel.app';
    expect(resolveWebhookPublicUrl('slugabc')).toBe(
      'https://khroma-preview.vercel.app/api/webhooks/asaas/slugabc',
    );
  });

  it('resolveWebhookPublicUrl lança ValidationError sem APP_URL nem VERCEL_URL', () => {
    process.env.APP_URL = '';
    process.env.VERCEL_URL = '';
    expect(() => resolveWebhookPublicUrl('slug')).toThrow(/APP_URL/);
  });

  it('classifica HTTP 503 e 429 como erros transitórios', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify({}), { status: 503 })),
    );
    await expect(
      asaasRequest({ environment: 'PRODUCTION', apiKey: 'secret-key', method: 'GET', path: '/myAccount' }),
    ).rejects.toMatchObject({ status: 503, isTransient: true });

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify({}), { status: 429 })),
    );
    await expect(
      asaasRequest({ environment: 'PRODUCTION', apiKey: 'secret-key', method: 'GET', path: '/myAccount' }),
    ).rejects.toMatchObject({ status: 429, isTransient: true });
  });

  it('classifica HTTP 401 como não transitório e mascara a apiKey', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({ errors: [{ description: 'Chave super-secret-key recusada' }] }),
          { status: 401 },
        ),
      ),
    );
    const rejection = await asaasRequest({
      environment: 'PRODUCTION',
      apiKey: 'super-secret-key',
      method: 'GET',
      path: '/myAccount',
    }).catch((err: unknown) => err);

    expect(rejection).toBeInstanceOf(AsaasApiError);
    expect((rejection as AsaasApiError).isTransient).toBe(false);
    expect((rejection as AsaasApiError).message).not.toContain('super-secret-key');
  });
});
