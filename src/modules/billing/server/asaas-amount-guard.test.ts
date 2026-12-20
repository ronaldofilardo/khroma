import { describe, expect, it } from 'vitest';
import { isAmountMismatch } from './asaas-amount-guard';

describe('isAmountMismatch', () => {
  it('aceita pagamento exato e dentro da tolerância de R$ 0,01', () => {
    expect(isAmountMismatch(100, 100)).toBe(false);
    expect(isAmountMismatch(100, 99.99)).toBe(false);
  });

  it('aceita pagamento a maior (juros ou multa em atraso)', () => {
    expect(isAmountMismatch(100, 105.45)).toBe(false);
  });

  it('rejeita pagamento a menor além da tolerância', () => {
    expect(isAmountMismatch(100, 99.98)).toBe(true);
    expect(isAmountMismatch(100, 50)).toBe(true);
  });

  it('ignora verificação quando valor pago não foi informado', () => {
    expect(isAmountMismatch(100, undefined)).toBe(false);
  });
});
