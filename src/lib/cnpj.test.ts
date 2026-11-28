import { describe, expect, it } from 'vitest';
import { formatCnpj, isValidCnpj, normalizeCnpj } from './cnpj';

describe('CNPJ', () => {
  it('normaliza removendo máscara e não dígitos', () => {
    expect(normalizeCnpj('11.222.333/0001-81')).toBe('11222333000181');
    expect(normalizeCnpj('11 222 333 0001 81')).toBe('11222333000181');
  });

  it('formata com a máscara oficial quando completo', () => {
    expect(formatCnpj('11222333000181')).toBe('11.222.333/0001-81');
    expect(formatCnpj('11.222.333/0001-81')).toBe('11.222.333/0001-81');
  });

  it('formata progressivamente durante a digitação', () => {
    expect(formatCnpj('1')).toBe('1');
    expect(formatCnpj('112')).toBe('11.2');
    expect(formatCnpj('1122233')).toBe('11.222.33');
    expect(formatCnpj('11222333')).toBe('11.222.333');
    expect(formatCnpj('11222333000')).toBe('11.222.333/000');
    expect(formatCnpj('112223330001')).toBe('11.222.333/0001');
    expect(formatCnpj('1122233300018')).toBe('11.222.333/0001-8');
  });

  it('valida CNPJs com dígitos verificadores corretos', () => {
    expect(isValidCnpj('11222333000181')).toBe(true);
    expect(isValidCnpj('11.222.333/0001-81')).toBe(true);
    expect(isValidCnpj('00000000000191')).toBe(true);
    expect(isValidCnpj('34028316000103')).toBe(true);
  });

  it('rejeita dígito verificador incorreto', () => {
    expect(isValidCnpj('11222333000180')).toBe(false);
    expect(isValidCnpj('11222333000191')).toBe(false);
    expect(isValidCnpj('00000000000101')).toBe(false);
  });

  it('rejeita comprimento diferente de 14 dígitos', () => {
    expect(isValidCnpj('')).toBe(false);
    expect(isValidCnpj('1122233300018')).toBe(false);
    expect(isValidCnpj('112223330001811')).toBe(false);
  });

  it('rejeita sequência de dígito repetido, mesmo satisfazendo o módulo 11', () => {
    expect(isValidCnpj('00000000000000')).toBe(false);
    expect(isValidCnpj('11111111111111')).toBe(false);
    expect(isValidCnpj('99999999999999')).toBe(false);
  });
});
