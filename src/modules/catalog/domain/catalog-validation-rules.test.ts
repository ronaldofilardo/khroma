import { describe, expect, it } from 'vitest';
import {
  getShareValidationError,
} from './catalog-participation-rules';
import { getPolicyDaysValidationError } from './delinquency-policy-rules';

describe('getShareValidationError', () => {
  it('aceita parcela entre 0 (exclusivo) e 100', () => {
    expect(getShareValidationError(33.33)).toBeNull();
    expect(getShareValidationError(100)).toBeNull();
  });

  it('recusa parcela zero, negativa ou acima de 100', () => {
    expect(getShareValidationError(0)).toContain('maior que zero');
    expect(getShareValidationError(-5)).toContain('maior que zero');
    expect(getShareValidationError(100.01)).toContain('100%');
    expect(getShareValidationError(Number.NaN)).toBe('Parcela inválida.');
  });
});

describe('getPolicyDaysValidationError (Q-07: parâmetros separados)', () => {
  it('aceita dias inteiros não negativos, mesmo com tolerância maior', () => {
    expect(getPolicyDaysValidationError({ blockAfterDays: 5, toleranceDays: 7 })).toBeNull();
    expect(getPolicyDaysValidationError({ blockAfterDays: 0, toleranceDays: 0 })).toBeNull();
  });

  it('recusa valores negativos ou fracionários', () => {
    expect(getPolicyDaysValidationError({ blockAfterDays: -1, toleranceDays: 0 })).toContain(
      'bloqueio',
    );
    expect(getPolicyDaysValidationError({ blockAfterDays: 5, toleranceDays: 1.5 })).toContain(
      'tolerância',
    );
  });
});
