import { describe, it, expect, vi, beforeEach } from 'vitest';
import { lookupCep } from './cep-service';

describe('lookupCep', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('retorna null para CEP com menos de 8 dígitos', async () => {
    const result = await lookupCep('01001');
    expect(result).toBeNull();
  });

  it('retorna endereço normalizado do ViaCEP quando disponível', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          logradouro: 'Praça da Sé',
          bairro: 'Sé',
          localidade: 'São Paulo',
          uf: 'SP',
        }),
      }),
    );

    const result = await lookupCep('01001-000');
    expect(result).toEqual({
      cep: '01001000',
      street: 'Praça da Sé',
      neighborhood: 'Sé',
      city: 'São Paulo',
      state: 'SP',
    });
  });

  it('usa BrasilAPI como fallback quando ViaCEP falha', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockRejectedValueOnce(new Error('timeout'))
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            street: 'Av. Paulista',
            neighborhood: 'Bela Vista',
            city: 'São Paulo',
            state: 'SP',
          }),
        }),
    );

    const result = await lookupCep('01310-100');
    expect(result?.street).toBe('Av. Paulista');
    expect(result?.state).toBe('SP');
  });
});
