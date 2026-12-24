import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ValidationError } from '@/server/errors';
import {
  canSimulateAsaasBoleto,
  createAsaasBoleto,
  createAsaasBoletoWithDetails,
  resolveGlobalAsaasBaseUrl,
} from './asaas-charge-creator';

const baseInput = {
  amount: 100,
  dueDate: new Date('2027-01-15T00:00:00.000Z'),
  description: 'Fatura teste',
  externalReference: 'ref-1',
  asaasCustomerId: 'cus_123',
};

describe('asaas-charge-creator extra', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('resolve base URL a partir da env ou NODE_ENV', () => {
    vi.stubEnv('ASAAS_API_URL', '');
    vi.stubEnv('NODE_ENV', 'production');
    expect(resolveGlobalAsaasBaseUrl()).toBe('https://api.asaas.com/v3');

    vi.stubEnv('NODE_ENV', 'test');
    expect(resolveGlobalAsaasBaseUrl()).toBe('https://sandbox.asaas.com/api/v3');

    vi.stubEnv('ASAAS_API_URL', 'https://custom.asaas.local/v3');
    expect(resolveGlobalAsaasBaseUrl()).toBe('https://custom.asaas.local/v3');
  });

  it('falha fechado em produção sem apiKey ou sem asaasCustomerId', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('ASAAS_ALLOW_SIMULATION', 'true');
    expect(canSimulateAsaasBoleto()).toBe(false);

    await expect(createAsaasBoletoWithDetails(baseInput, undefined)).rejects.toThrow(ValidationError);
    await expect(createAsaasBoletoWithDetails({ ...baseInput, asaasCustomerId: null }, 'key-1')).rejects.toThrow(
      ValidationError,
    );
  });

  it('emite boleto real e filtra URLs não HTTPS', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 'pay_1', invoiceUrl: 'https://asaas.com/i/1', bankSlipUrl: 'http://insecure/b' }),
      }),
    );
    const created = await createAsaasBoletoWithDetails(baseInput, 'key-1');
    expect(created).toEqual({ id: 'pay_1', invoiceUrl: 'https://asaas.com/i/1', bankSlipUrl: null });
  });

  it('lança erro quando Asaas retorna HTTP não OK ou payload sem id', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce({ ok: false, status: 502 }));
    await expect(createAsaasBoletoWithDetails(baseInput, 'key-1')).rejects.toThrow('HTTP 502');

    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce({ ok: true, json: async () => ({}) }));
    await expect(createAsaasBoleto(baseInput, 'key-1')).rejects.toThrow('sem identificador');
  });
});
