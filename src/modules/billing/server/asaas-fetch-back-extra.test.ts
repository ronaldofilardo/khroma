import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { verifyAsaasPayment } from './asaas-fetch-back';

describe('verifyAsaasPayment extra', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('falha fechado em produção sem apiKey e simula em test sem apiKey ou com asaas_sim_', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('ASAAS_ALLOW_SIMULATION', 'true');
    expect(await verifyAsaasPayment('pay_1', undefined)).toEqual({ confirmed: false, status: 'MISSING_API_KEY' });

    vi.stubEnv('NODE_ENV', 'test');
    expect(await verifyAsaasPayment('pay_1', '')).toEqual({ confirmed: true, status: 'RECEIVED' });
    expect(await verifyAsaasPayment('asaas_sim_123', 'key-1')).toEqual({ confirmed: true, status: 'RECEIVED' });
  });

  it('trata HTTP não OK, erro de rede, UNKNOWN e status pago real', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce({ ok: false, status: 404 }));
    expect(await verifyAsaasPayment('pay_1', 'key-1')).toEqual({ confirmed: false, status: 'HTTP_404' });

    vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new Error('timeout')));
    expect(await verifyAsaasPayment('pay_1', 'key-1')).toEqual({ confirmed: false, status: 'ERROR_timeout' });

    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce({ ok: true, json: async () => ({}) }));
    expect(await verifyAsaasPayment('pay_1', 'key-1')).toEqual({ confirmed: false, status: 'UNKNOWN', value: undefined });

    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce({ ok: true, json: async () => ({ status: 'CONFIRMED', value: 120 }) }));
    expect(await verifyAsaasPayment('pay_1', 'key-1')).toEqual({ confirmed: true, status: 'CONFIRMED', value: 120 });
  });
});
