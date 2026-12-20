import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ValidationError } from '@/server/errors';

const decryptMock = vi.hoisted(() => vi.fn((stored: string) => stored.replace(/^enc:/, '')));
vi.mock('@/lib/encrypt', () => ({
  decryptField: decryptMock,
  normalizeDocument: (doc: string) => doc.replace(/\D/g, ''),
}));

import { resolveConsumerCpfCnpj } from './integrator-asaas-document';

describe('integrator-asaas-document', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('prioriza documentEncrypted sobre document e responsibleCpfEncrypted', () => {
    const result = resolveConsumerCpfCnpj({
      documentEncrypted: 'enc:12.345.678/0001-95',
      document: '12345678901',
      responsibleCpfEncrypted: 'enc:98765432100',
    });
    expect(result).toBe('12345678000195');
  });

  it('usa document quando documentEncrypted está ausente', () => {
    expect(resolveConsumerCpfCnpj({ document: '123.456.789-01' })).toBe('12345678901');
  });

  it('usa responsibleCpfEncrypted como último fallback', () => {
    expect(resolveConsumerCpfCnpj({ responsibleCpfEncrypted: 'enc:987.654.321-00' })).toBe('98765432100');
  });

  it('lança ValidationError guiado quando nenhum CPF/CNPJ válido existe', () => {
    expect(() => resolveConsumerCpfCnpj({ document: '123' })).toThrow(ValidationError);
    expect(() => resolveConsumerCpfCnpj({})).toThrow(/CPF\/CNPJ/);
  });
});
