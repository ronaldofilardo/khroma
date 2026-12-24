import { describe, expect, it } from 'vitest';
import { AppError, ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { translateErrorMessage } from './error-translator';

describe('translateErrorMessage extra', () => {
  it('usa fallbacks para AppError, ValidationError, ForbiddenError, NotFoundError e ConflictError', () => {
    expect(translateErrorMessage(new ValidationError(''))).toContain('corrija os campos');
    expect(translateErrorMessage(new ForbiddenError(''))).toContain('permissão');
    expect(translateErrorMessage(new NotFoundError(''))).toContain('não existe');
    expect(translateErrorMessage(new ConflictError('conflito real'))).toBe('conflito real');
    expect(translateErrorMessage(new AppError('INTERNAL_SERVER_ERROR', 500, 'erro app'))).toBe('erro app');
  });

  it('traduz erros Prisma P2002 (document, email, serial, genérico), P2003, P2025 e P2028', () => {
    expect(translateErrorMessage({ code: 'P2002', meta: { target: 'document_hash' } })).toContain('CNPJ/CPF');
    expect(translateErrorMessage({ code: 'P2002', meta: { target: 'email' } })).toContain('e-mail');
    expect(translateErrorMessage({ code: 'P2002', meta: { target: 'serial_number' } })).toContain('número de série');
    expect(translateErrorMessage({ code: 'P2002' })).toContain('dados únicos');
    expect(translateErrorMessage({ code: 'P2003' })).toContain('dependente');
    expect(translateErrorMessage({ code: 'P2025' })).toContain('não foi localizado');
    expect(translateErrorMessage({ code: 'P2028' })).toContain('tempo limite');
    expect(translateErrorMessage({ code: 'P9999' })).toContain('Não foi possível');
  });

  it('traduz erros de rede, unique constraint textual e desconhecidos', () => {
    expect(translateErrorMessage(new Error('fetch failed'))).toContain('Oscilação temporária');
    expect(translateErrorMessage(new Error('UNIQUE constraint failed'))).toContain('mesmos dados');
    expect(translateErrorMessage('valor qualquer')).toContain('Não foi possível');
  });
});
