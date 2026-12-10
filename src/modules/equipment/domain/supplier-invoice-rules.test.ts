import { describe, expect, it } from 'vitest';
import { validateBatchCodeFormat, validateSupplierInvoiceNumber } from './supplier-invoice-rules';

describe('supplier-invoice-rules', () => {
  it('aceita NF do fornecedor vazia ou nula por ser opcional', () => {
    expect(validateSupplierInvoiceNumber(undefined)).toEqual({ valid: true });
    expect(validateSupplierInvoiceNumber(null)).toEqual({ valid: true });
    expect(validateSupplierInvoiceNumber('   ')).toEqual({ valid: true });
  });

  it('aceita NF do fornecedor com dígitos, barra e hífen', () => {
    expect(validateSupplierInvoiceNumber('000123456/01-A')).toEqual({ valid: true });
  });

  it('rejeita NF do fornecedor com mais de 100 caracteres', () => {
    const result = validateSupplierInvoiceNumber('9'.repeat(101));
    expect(result.valid).toBe(false);
    expect(result.error).toContain('100');
  });

  it('rejeita NF do fornecedor com caracteres especiais inválidos', () => {
    const result = validateSupplierInvoiceNumber('NF@123#');
    expect(result.valid).toBe(false);
    expect(result.error).toContain('caracteres inválidos');
  });

  it('rejeita código do lote puramente numérico', () => {
    const result = validateBatchCodeFormat('123456');
    expect(result.valid).toBe(false);
    expect(result.error).toContain('NF do Fornecedor');
  });

  it('aceita código do lote alfanumérico válido', () => {
    expect(validateBatchCodeFormat('LOT-2026-01')).toEqual({ valid: true });
  });
});
