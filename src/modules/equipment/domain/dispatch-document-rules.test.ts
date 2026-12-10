import { describe, expect, it } from 'vitest';
import { validateTransportInvoiceNumber } from './dispatch-document-rules';

describe('dispatch-document-rules', () => {
  it('rejeita NF obrigatória vazia', () => {
    const result = validateTransportInvoiceNumber('', true);
    expect(result.valid).toBe(false);
    expect(result.error).toContain('NF de transporte');
  });

  it('aceita NF opcional vazia retornando normalized null', () => {
    expect(validateTransportInvoiceNumber('   ', false)).toEqual({
      valid: true,
      normalized: null,
    });
  });

  it('rejeita NF menor que 3 caracteres ou maior que 100 caracteres', () => {
    expect(validateTransportInvoiceNumber('12', true).valid).toBe(false);
    expect(validateTransportInvoiceNumber('9'.repeat(101), true).valid).toBe(false);
  });

  it('rejeita NF com caracteres inválidos e aceita formato padrão', () => {
    expect(validateTransportInvoiceNumber('NF@999', true).valid).toBe(false);
    expect(validateTransportInvoiceNumber('  NF-e 000456/01  ', true)).toEqual({
      valid: true,
      normalized: 'NF-e 000456/01',
    });
  });
});
