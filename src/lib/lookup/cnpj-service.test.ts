import { describe, it, expect, vi, beforeEach } from 'vitest';
import { lookupCnpj } from './cnpj-service';

describe('lookupCnpj', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('retorna null para CNPJ inválido antes de chamar fetch', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    const result = await lookupCnpj('11.111.111/1111-11');
    expect(result).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('retorna dados normalizados da BrasilAPI quando disponível', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          razao_social: 'EMPRESA TESTE LTDA',
          nome_fantasia: 'TESTE',
          cep: '01001-000',
          logradouro: 'PRACA DA SE',
          numero: '100',
          bairro: 'SE',
          municipio: 'SAO PAULO',
          uf: 'SP',
          descricao_situacao_cadastral: 'ATIVA',
        }),
      }),
    );

    const result = await lookupCnpj('11.222.333/0001-81');
    expect(result?.legalName).toBe('EMPRESA TESTE LTDA');
    expect(result?.cep).toBe('01001000');
  });

  it('usa ReceitaWS como fallback quando BrasilAPI falha', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce({ ok: false })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            status: 'OK',
            nome: 'EMPRESA FALLBACK SA',
            fantasia: 'FALLBACK',
            cep: '01310-100',
            logradouro: 'AV PAULISTA',
            numero: '200',
            bairro: 'BELA VISTA',
            municipio: 'SAO PAULO',
            uf: 'SP',
            situacao: 'ATIVA',
          }),
        }),
    );

    const result = await lookupCnpj('11.222.333/0001-81');
    expect(result?.legalName).toBe('EMPRESA FALLBACK SA');
  });
});
