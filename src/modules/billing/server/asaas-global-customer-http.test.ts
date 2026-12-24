import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ decryptField: vi.fn() }));

vi.mock('@/lib/encrypt', () => ({ decryptField: mocks.decryptField }));
vi.mock('./asaas-charge-creator', () => ({ resolveGlobalAsaasBaseUrl: vi.fn(() => 'https://sandbox.asaas.com/api/v3') }));

import { createGlobalAsaasCustomer, decryptOptionalDocument, onlyDigits } from './asaas-global-customer-http';

describe('asaas-global-customer-http', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('normaliza dígitos e descriptografa documento com fallback seguro', () => {
    expect(onlyDigits('12.345-678/0001')).toBe('123456780001');
    expect(onlyDigits(null)).toBe('');
    expect(decryptOptionalDocument(null)).toBe('');

    mocks.decryptField.mockReturnValueOnce('12345678901');
    expect(decryptOptionalDocument('cipher')).toBe('12345678901');

    mocks.decryptField.mockImplementationOnce(() => {
      throw new Error('bad cipher');
    });
    expect(decryptOptionalDocument('bad')).toBe('');
  });

  it('cria cliente no Asaas com email/phone opcionais', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce({ ok: true, json: async () => ({ id: 'cus_99' }) }));
    const id = await createGlobalAsaasCustomer({
      name: 'Acme',
      cpfCnpj: '11222333000181',
      email: 'a@b.com',
      phone: '11999990000',
      externalReference: 'org-1',
      apiKey: 'key-1',
    });
    expect(id).toBe('cus_99');
  });

  it('lança erro para HTTP não OK ou resposta sem id', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce({ ok: false, status: 400 }));
    await expect(
      createGlobalAsaasCustomer({ name: 'Acme', cpfCnpj: '123', externalReference: 'org-1', apiKey: 'k' }),
    ).rejects.toThrow('HTTP 400');

    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce({ ok: true, json: async () => ({}) }));
    await expect(
      createGlobalAsaasCustomer({ name: 'Acme', cpfCnpj: '123', externalReference: 'org-1', apiKey: 'k' }),
    ).rejects.toThrow('sem identificador');
  });
});
