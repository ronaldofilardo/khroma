import { describe, expect, it } from 'vitest';
import { ConflictError, ValidationError } from '@/server/errors';
import {
  collectFormValues,
  failureFormState,
  initialFormState,
  successFormState,
} from './form-state';

function sampleFormData(): FormData {
  const formData = new FormData();
  formData.set('email', 'carlos@gestor.com');
  formData.set('password', 'senha-forte-123');
  return formData;
}

describe('form-state (F6)', () => {
  it('estado inicial não está ok e não tem mensagem', () => {
    expect(initialFormState.ok).toBe(false);
    expect(initialFormState.message).toBe('');
    expect(initialFormState.values).toBeUndefined();
  });

  it('sucesso não preserva valores: o formulário deve limpar', () => {
    const state = successFormState('Gestor cadastrado com sucesso.');
    expect(state.ok).toBe(true);
    expect(state.message).toBe('Gestor cadastrado com sucesso.');
    expect(state.values).toBeUndefined();
  });

  it('falha preserva valores não sensíveis, mas omite senha', () => {
    const state = failureFormState(
      new ConflictError('CNPJ já cadastrado para outra organização.'),
      sampleFormData(),
    );
    expect(state.ok).toBe(false);
    expect(state.message).toBe('CNPJ já cadastrado para outra organização.');
    expect(state.values?.['email']).toBe('carlos@gestor.com');
    expect(state.values?.['password']).toBeUndefined();
  });

  it('não devolve outros campos de autenticação na resposta de falha', () => {
    const formData = new FormData();
    formData.set('newPassword', 'senha-nova');
    formData.set('accessToken', 'token-de-acesso');
    formData.set('client_secret', 'segredo');
    formData.set('fullName', 'Carlos Silva');

    expect(collectFormValues(formData)).toEqual({ fullName: 'Carlos Silva' });
  });

  it('ValidationError expõe os erros de campo', () => {
    const state = failureFormState(
      new ValidationError('Dados inválidos para Gestor.', {
        document: ['CNPJ inválido: dígitos verificadores não conferem.'],
      }),
      new FormData(),
    );
    expect(state.ok).toBe(false);
    expect(state.fieldErrors?.['document']).toEqual([
      'CNPJ inválido: dígitos verificadores não conferem.',
    ]);
  });

  it('erro inesperado vira mensagem genérica sem vazar detalhe interno', () => {
    const state = failureFormState(new Error('stack trace secreta do servidor'));
    expect(state.ok).toBe(false);
    expect(state.message).toBe('Não foi possível concluir a operação. Tente novamente.');
    expect(JSON.stringify(state)).not.toContain('stack trace');
  });

  it('collectFormValues copia apenas campos de texto', () => {
    const formData = new FormData();
    formData.set('name', 'Gestor Regional Sul');
    formData.set('avatar', new Blob(['bin']), 'foto.png');
    expect(collectFormValues(formData)).toEqual({ name: 'Gestor Regional Sul' });
  });
});
