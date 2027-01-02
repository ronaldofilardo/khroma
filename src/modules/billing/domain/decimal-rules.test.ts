import { describe, expect, it } from 'vitest';
import { roundAmount } from './decimal-rules';
import { round2 } from '@/modules/distribution/domain/participation-rules';
import { evaluateAccess } from './access-evaluation-rules';

describe('Slice 2.2/2.3 — precisão monetária e toleranceDays', () => {
  it('roundAmount corrige viés IEEE-754 em 1.005 e 35.855', () => {
    expect(roundAmount(1.005)).toBe(1.01);
    expect(roundAmount(35.855)).toBe(35.86);
    expect(roundAmount(-1.005)).toBe(-1.01);
  });

  it('round2 corrige viés IEEE-754 em 1.005 e 35.855', () => {
    expect(round2(1.005)).toBe(1.01);
    expect(round2(35.855)).toBe(35.86);
  });

  it('evaluateAccess soma blockAfterDays + toleranceDays no bloqueio', () => {
    const dueDate = new Date('2026-12-01T12:00:00Z');
    const withinTolerance = evaluateAccess({
      today: new Date('2026-12-18T12:00:00Z'),
      charges: [{ id: 'c1', consumerAccountId: 'a1', dueDate, status: 'EMITIDA' }],
      reports: [],
      blockAfterDays: 15,
      toleranceDays: 5,
    });
    const pastTolerance = evaluateAccess({
      today: new Date('2026-12-22T12:00:00Z'),
      charges: [{ id: 'c1', consumerAccountId: 'a1', dueDate, status: 'EMITIDA' }],
      reports: [],
      blockAfterDays: 15,
      toleranceDays: 5,
    });

    expect(withinTolerance.contaBlocks).toEqual([]);
    expect(pastTolerance.contaBlocks).toHaveLength(1);
  });
});
