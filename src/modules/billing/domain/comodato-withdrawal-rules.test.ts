import { describe, expect, it } from 'vitest';
import {
  computeReturnDeadline,
  getWithdrawalTransitionError,
  isWithdrawalOverdue,
} from './comodato-withdrawal-rules';

describe('comodato-withdrawal-rules', () => {
  it('calcula prazo de 30 dias corridos e verifica vencimento', () => {
    const start = new Date('2026-12-01T10:00:00.000Z');
    const deadline = computeReturnDeadline(start);

    expect(deadline.toISOString()).toBe('2026-12-31T10:00:00.000Z');
    expect(isWithdrawalOverdue(deadline, new Date('2026-12-31T10:00:00.000Z'))).toBe(false);
    expect(isWithdrawalOverdue(deadline, new Date('2026-12-31T10:00:01.000Z'))).toBe(true);
  });

  it('permite devolução mesmo após multa aplicada, mas bloqueia reinstalação/multa duplicada', () => {
    expect(getWithdrawalTransitionError('AGUARDANDO_DESTINO', 'RETURN')).toBeNull();
    expect(getWithdrawalTransitionError('AGUARDANDO_DESTINO', 'REINSTALL')).toBeNull();
    expect(getWithdrawalTransitionError('AGUARDANDO_DESTINO', 'PENALTY')).toBeNull();
    expect(getWithdrawalTransitionError('MULTA_APLICADA', 'RETURN')).toBeNull();
    expect(getWithdrawalTransitionError('MULTA_APLICADA', 'REINSTALL')).toContain('MULTA_APLICADA');
    expect(getWithdrawalTransitionError('MULTA_APLICADA', 'PENALTY')).toContain('MULTA_APLICADA');
    expect(getWithdrawalTransitionError('DEVOLVIDO', 'RETURN')).toContain('DEVOLVIDO');
  });
});
