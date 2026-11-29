import { describe, expect, it } from 'vitest';
import { canTransitionRun, getTransitionError } from './distribution-rules';

describe('transições de status do lote (Q-12)', () => {
  it('permite PREVISTO → PAGO → CONCILIADO', () => {
    expect(canTransitionRun('PREVISTO', 'PAGO')).toBe(true);
    expect(canTransitionRun('PAGO', 'CONCILIADO')).toBe(true);
  });

  it('não permite pular etapa nem reabrir lote conciliado', () => {
    expect(canTransitionRun('PREVISTO', 'CONCILIADO')).toBe(false);
    expect(canTransitionRun('CONCILIADO', 'PAGO')).toBe(false);
    expect(canTransitionRun('PAGO', 'PREVISTO')).toBe(false);
    expect(canTransitionRun('PAGO', 'PAGO')).toBe(false);
  });

  it('explica o motivo da transição inválida em pt-BR', () => {
    expect(getTransitionError('PREVISTO', 'PAGO')).toBeNull();
    expect(getTransitionError('PREVISTO', 'CONCILIADO')).toContain('PAGO');
    expect(getTransitionError('CONCILIADO', 'PAGO')).toContain('já conciliado');
    expect(getTransitionError('PAGO', 'PAGO')).toContain('já está como PAGO');
  });
});
