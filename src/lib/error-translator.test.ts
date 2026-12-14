import { describe, expect, it } from 'vitest';
import {
  ValidationError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
} from '@/server/errors';
import { translateErrorMessage } from './error-translator';

describe('error-translator (R-35)', () => {
  it('preserva mensagem canônica de ValidationError', () => {
    const error = new ValidationError('Dados de formulário incompletos.');
    expect(translateErrorMessage(error)).toBe('Dados de formulário incompletos.');
  });

  it('preserva mensagem de ForbiddenError', () => {
    const error = new ForbiddenError('Acesso restrito ao gestor da carteira.');
    expect(translateErrorMessage(error)).toBe('Acesso restrito ao gestor da carteira.');
  });

  it('preserva mensagem de NotFoundError', () => {
    const error = new NotFoundError('Integrador não localizado.');
    expect(translateErrorMessage(error)).toBe('Integrador não localizado.');
  });

  it('preserva mensagem de ConflictError', () => {
    const error = new ConflictError('CNPJ já cadastrado para outra organização.');
    expect(translateErrorMessage(error)).toBe('CNPJ já cadastrado para outra organização.');
  });

  it('traduz erro P2002 de CNPJ duplicado do Prisma', () => {
    const error = { code: 'P2002', meta: { target: ['document_hash'] } };
    expect(translateErrorMessage(error)).toBe(
      'Este CNPJ/CPF já está cadastrado para outra organização na rede.',
    );
  });

  it('traduz erro P2002 de e-mail duplicado do Prisma', () => {
    const error = { code: 'P2002', meta: { target: 'email' } };
    expect(translateErrorMessage(error)).toBe(
      'Já existe um usuário cadastrado com este endereço de e-mail.',
    );
  });

  it('traduz erro P2002 de serial duplicado do Prisma', () => {
    const error = { code: 'P2002', meta: { target: ['serial_number'] } };
    expect(translateErrorMessage(error)).toBe(
      'Já existe um equipamento cadastrado com este número de série.',
    );
  });

  it('traduz erro P2028 de timeout de transação do Prisma', () => {
    const error = { code: 'P2028', message: 'Transaction API error: Transaction not found.' };
    expect(translateErrorMessage(error)).toBe(
      'A operação excedeu o tempo limite no servidor. Tente novamente em instantes.',
    );
  });

  it('traduz erro de rede/conexão com mensagem amigável', () => {
    const error = new Error('fetch failed ECONNREFUSED');
    expect(translateErrorMessage(error)).toBe(
      'Oscilação temporária de conexão com o servidor. Tente novamente em instantes.',
    );
  });

  it('erro genérico desconhecido vira mensagem acolhedora sem vazar dados', () => {
    const error = new Error('syntax error at or near SELECT');
    expect(translateErrorMessage(error)).toBe(
      'Não foi possível concluir a operação. Tente novamente.',
    );
  });
});
