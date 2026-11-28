import { describe, expect, it } from 'vitest';
import { maskCnpj, maskCpf, maskDocument, maskEmail, maskPhone } from '@/lib/mask';

/** Mascaramento de exibição. O valor original nunca aparece por inteiro. */

describe('maskCpf', () => {
  it('preserva apenas o miolo do documento', () => {
    expect(maskCpf('123.456.789-01')).toBe('***.456.789-**');
  });

  it('devolve máscara neutra para tamanho inválido', () => {
    expect(maskCpf('1234')).toBe('***');
  });
});

describe('maskCnpj', () => {
  it('preserva apenas os grupos centrais', () => {
    expect(maskCnpj('12.345.678/0001-90')).toBe('**.345.678/****-**');
  });

  it('devolve máscara neutra para tamanho inválido', () => {
    expect(maskCnpj('123')).toBe('***');
  });
});

describe('maskDocument', () => {
  it('roteia 11 dígitos para a máscara de CPF', () => {
    expect(maskDocument('12345678901')).toBe(maskCpf('12345678901'));
  });

  it('roteia 14 dígitos para a máscara de CNPJ', () => {
    expect(maskDocument('12345678000190')).toBe(maskCnpj('12345678000190'));
  });

  it('devolve máscara neutra para comprimento fora de CPF e CNPJ', () => {
    expect(maskDocument('123456')).toBe('***');
  });
});

describe('maskEmail', () => {
  it('mantém a primeira letra e o domínio', () => {
    expect(maskEmail('ronaldo@khroma.app')).toBe('r******@khroma.app');
  });

  it('devolve máscara neutra quando não há domínio', () => {
    expect(maskEmail('sem-arroba')).toBe('***');
  });
});

describe('maskPhone', () => {
  it('mantém DDD e últimos quatro dígitos', () => {
    expect(maskPhone('+55 (11) 98765-4321')).toBe('(55) ****-4321');
  });

  it('devolve máscara neutra para número curto', () => {
    expect(maskPhone('1234')).toBe('***');
  });
});
