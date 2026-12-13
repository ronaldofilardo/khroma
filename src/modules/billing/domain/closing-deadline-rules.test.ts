import { describe, expect, it } from 'vitest';
import {
  findCurrentDeadlineConfig,
  getDueDateAheadError,
  resolveSettlementDueDate,
  type DeadlineConfigSnapshot,
} from './closing-deadline-rules';
import { validateDeadlineValues, validateSettlementDay } from './closing-deadline-validation-rules';

describe('resolveSettlementDueDate', () => {
  it('vence no dia de acerto do mês seguinte ao período', () => {
    expect(resolveSettlementDueDate('2026-11', 2).toISOString()).toBe('2026-12-02T12:00:00.000Z');
  });

  it('vira o ano ao fechar dezembro', () => {
    expect(resolveSettlementDueDate('2026-12', 15).toISOString()).toBe('2027-01-15T12:00:00.000Z');
  });

  it('ajusta o dia 31 ao último dia de fevereiro', () => {
    expect(resolveSettlementDueDate('2027-01', 31).toISOString()).toBe('2027-02-28T12:00:00.000Z');
  });
});

describe('validateSettlementDay', () => {
  it('aceita de 1 a 31 e recusa o resto', () => {
    expect(validateSettlementDay(1)).toBeNull();
    expect(validateSettlementDay(31)).toBeNull();
    expect(validateSettlementDay(0)).not.toBeNull();
    expect(validateSettlementDay(32)).not.toBeNull();
    expect(validateSettlementDay(1.5)).not.toBeNull();
  });
});

describe('validateDeadlineValues', () => {
  it('aceita prazos de 0 a 60 dias', () => {
    expect(validateDeadlineValues({ contestationDays: 0, minDaysBeforeDue: 60 })).toBeNull();
  });

  it('recusa prazos fora da faixa', () => {
    expect(validateDeadlineValues({ contestationDays: -1, minDaysBeforeDue: 3 })).not.toBeNull();
    expect(validateDeadlineValues({ contestationDays: 5, minDaysBeforeDue: 61 })).not.toBeNull();
  });
});

describe('findCurrentDeadlineConfig', () => {
  const configs: DeadlineConfigSnapshot[] = [
    { id: 'a', version: 1, contestationDays: 5, minDaysBeforeDue: 3, validFrom: new Date('2026-01-01T00:00:00Z'), validTo: new Date('2026-06-01T00:00:00Z') },
    { id: 'b', version: 2, contestationDays: 7, minDaysBeforeDue: 2, validFrom: new Date('2026-06-01T00:00:00Z'), validTo: null },
  ];

  it('retorna a vigência que cobre a data', () => {
    expect(findCurrentDeadlineConfig(configs, new Date('2026-03-01T00:00:00Z'))?.id).toBe('a');
    expect(findCurrentDeadlineConfig(configs, new Date('2026-07-01T00:00:00Z'))?.id).toBe('b');
  });

  it('retorna null quando nenhuma vigência cobre a data', () => {
    expect(findCurrentDeadlineConfig(configs, new Date('2025-12-31T00:00:00Z'))).toBeNull();
  });
});

describe('getDueDateAheadError', () => {
  const now = new Date('2026-11-22T12:00:00.000Z');

  it('recusa vencimento mais próximo que a antecedência mínima', () => {
    expect(
      getDueDateAheadError({ dueDate: new Date('2026-11-24T12:00:00.000Z'), now, minDaysBeforeDue: 3 }),
    ).not.toBeNull();
  });

  it('aceita vencimento com antecedência suficiente', () => {
    expect(
      getDueDateAheadError({ dueDate: new Date('2026-12-02T12:00:00.000Z'), now, minDaysBeforeDue: 3 }),
    ).toBeNull();
  });
});
