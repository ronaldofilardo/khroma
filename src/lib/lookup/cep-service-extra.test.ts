import { afterEach, describe, expect, it, vi } from 'vitest';
import { lookupCep } from './cep-service';

describe('lookupCep extra', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('faz fallback para BrasilAPI quando ViaCEP retorna erro HTTP ou flag erro', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn()
        .mockResolvedValueOnce({ ok: false })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ street: 'Av B', neighborhood: 'Centro', city: 'Curitiba', state: 'PR' }),
        }),
    );
    expect(await lookupCep('80010-000')).toEqual({
      cep: '80010000',
      street: 'Av B',
      neighborhood: 'Centro',
      city: 'Curitiba',
      state: 'PR',
    });

    vi.stubGlobal(
      'fetch',
      vi.fn()
        .mockResolvedValueOnce({ ok: true, json: async () => ({ erro: true }) })
        .mockResolvedValueOnce({ ok: false }),
    );
    expect(await lookupCep('80010-000')).toBeNull();
  });

  it('retorna null quando ambos os provedores lançam exceção', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network')));
    expect(await lookupCep('01001-000')).toBeNull();
  });
});
