import { afterEach, describe, expect, it, vi } from 'vitest';
import { lookupCnpj } from './cnpj-service';

const VALID_CNPJ = '11.222.333/0001-81';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('lookupCnpj', () => {
  it('retorna null para CNPJ inválido', async () => {
    expect(await lookupCnpj('123')).toBeNull();
  });

  it('retorna resultado da BrasilAPI quando disponível', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        razao_social: 'Empresa Teste SA', nome_fantasia: 'Teste', cep: '01001-000',
        logradouro: 'Praça', numero: '1', bairro: 'Sé', municipio: 'São Paulo', uf: 'SP',
        descricao_situacao_cadastral: 'ATIVA', data_situacao_cadastral: '2020-01-01', ddd_telefone_1: '1130001000',
      }),
    }));
    const res = await lookupCnpj(VALID_CNPJ);
    expect(res?.legalName).toBe('Empresa Teste SA');
    expect(res?.cep).toBe('01001000');
  });

  it('faz fallback para ReceitaWS quando BrasilAPI falha', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockRejectedValueOnce(new Error('timeout'))
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          status: 'OK', nome: 'Empresa WS', fantasia: 'WS', cep: '01.001-000',
          logradouro: 'Av', numero: '10', bairro: 'Centro', municipio: 'SP', uf: 'SP',
          situacao: 'ATIVA', data_situacao: '01/01/2020', telefone: '1199990000',
        }),
      }));
    const res = await lookupCnpj(VALID_CNPJ);
    expect(res?.legalName).toBe('Empresa WS');
  });

  it('retorna null quando ambas falham ou ReceitaWS retorna ERROR', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce({ ok: false })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ status: 'ERROR' }) }));
    expect(await lookupCnpj(VALID_CNPJ)).toBeNull();

    vi.stubGlobal('fetch', vi.fn()
      .mockRejectedValueOnce(new Error('net'))
      .mockRejectedValueOnce(new Error('net')));
    expect(await lookupCnpj(VALID_CNPJ)).toBeNull();
  });
});
