import { describe, expect, it } from 'vitest';
import { calculateRequestFulfillment } from './request-fulfillment-rules';

describe('calculateRequestFulfillment', () => {
  it('mantém PENDENTE e calcula saldo restante em despacho parcial', () => {
    const outcome = calculateRequestFulfillment(3, 1, 'SN-001');
    expect(outcome.isPartial).toBe(true);
    expect(outcome.nextStatus).toBe('PENDENTE');
    expect(outcome.remainingQuantity).toBe(2);
    expect(outcome.note).toContain('Despacho parcial de 1 un (S/N: SN-001). Saldo restante: 2 un.');
  });

  it('concatena notas anteriores em múltiplos despachos parciais', () => {
    const outcome = calculateRequestFulfillment(2, 1, 'SN-002', 'Nota anterior');
    expect(outcome.isPartial).toBe(true);
    expect(outcome.remainingQuantity).toBe(1);
    expect(outcome.note).toContain('Nota anterior | Despacho parcial de 1 un');
  });

  it('marca ATENDIDO e zera saldo quando despacho atinge o total solicitado', () => {
    const outcome = calculateRequestFulfillment(2, 2, 'SN-001, SN-002');
    expect(outcome.isPartial).toBe(false);
    expect(outcome.nextStatus).toBe('ATENDIDO');
    expect(outcome.remainingQuantity).toBe(0);
    expect(outcome.note).toContain('Despachado(s) 2 equipamento(s)');
  });

  it('rejeita despacho maior que o saldo pendente', () => {
    expect(() => calculateRequestFulfillment(2, 3, 'SN-001, SN-002, SN-003')).toThrow('não pode exceder o saldo pendente');
  });
});
