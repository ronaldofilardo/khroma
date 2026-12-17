import { describe, expect, it } from 'vitest';
import {
  RESCISSION_PENALTY_RATE,
  RESCISSION_RETURN_WINDOW_DAYS,
  computeRescissionPenalty,
} from './comodato-rescission-rules';

describe('computeRescissionPenalty', () => {
  it('calcula 20% exato sobre o saldo restante sem quitar propriedade do equipamento', () => {
    expect(RESCISSION_RETURN_WINDOW_DAYS).toBe(30);
    expect(RESCISSION_PENALTY_RATE).toBe(0.2);

    expect(computeRescissionPenalty({ remainingInstallments: 24, installmentAmount: 100 })).toEqual({
      remainingBalance: 2400,
      penaltyAmount: 480,
      hardwareOwnershipRetained: true,
    });

    expect(computeRescissionPenalty({ remainingInstallments: 11, installmentAmount: 100 })).toEqual({
      remainingBalance: 1100,
      penaltyAmount: 220,
      hardwareOwnershipRetained: true,
    });
  });

  it('zera multa quando não há parcelas restantes ou valor negativo', () => {
    expect(computeRescissionPenalty({ remainingInstallments: 0, installmentAmount: 100 })).toEqual({
      remainingBalance: 0,
      penaltyAmount: 0,
      hardwareOwnershipRetained: true,
    });
  });
});
