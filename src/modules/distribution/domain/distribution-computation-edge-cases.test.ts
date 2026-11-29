import { describe, expect, it } from 'vitest';
import {
  closesWithBase,
  computeDistribution,
  type BaseContribution,
  type DistributionComputation,
  type ParticipationRule,
} from './distribution-rules';

const RULES: ParticipationRule[] = [
  { actor: 'SUPORTE', role: 'Operadora', sharePercent: 60 },
  {
    actor: 'SPE',
    role: 'SPE',
    sharePercent: 25,
    companyId: '11111111-1111-1111-1111-111111111111',
    label: 'SPE Vigilância',
  },
  { actor: 'GESTOR', role: 'Gestor de carteira', sharePercent: 15 },
];

function contribution(partial: Partial<BaseContribution>): BaseContribution {
  return {
    reportId: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    organizationId: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    managerId: null,
    managerName: null,
    licenseCount: 1,
    amount: 99.9,
    ...partial,
  };
}

function expectSuccessfulDistribution(
  result: ReturnType<typeof computeDistribution>,
): asserts result is DistributionComputation {
  expect(result).toHaveProperty('lines');
}

describe('computeDistribution edge cases', () => {
  it('a soma das linhas fecha exatamente com a base mesmo com resíduo', () => {
    const result = computeDistribution({
      period: '2026-11',
      rules: [
        { actor: 'SUPORTE', role: 'Operadora', sharePercent: 33.34 },
        { actor: 'SPE', role: 'SPE', sharePercent: 33.33, companyId: null },
        { actor: 'GESTOR', role: 'Gestor', sharePercent: 33.33 },
      ],
      contributions: [
        contribution({ managerId: 'g1', managerName: 'Gestor Alfa', amount: 0.07, licenseCount: 1 }),
      ],
    });
    expectSuccessfulDistribution(result);

    expect(result.baseAmount).toBe(0.07);
    expect(closesWithBase(result)).toBe(true);
    expect(result.lines.reduce((sum, line) => sum + line.amount, 0)).toBeCloseTo(0.07, 2);
  });

  it('sem participação de SPE a base é só SUPORTE e Gestor', () => {
    const result = computeDistribution({
      period: '2026-11',
      rules: [
        { actor: 'SUPORTE', role: 'Operadora', sharePercent: 85 },
        { actor: 'GESTOR', role: 'Gestor de carteira', sharePercent: 15 },
      ],
      contributions: [contribution({ managerId: 'g1', managerName: 'Gestor Alfa', amount: 199.8 })],
    });
    expectSuccessfulDistribution(result);

    expect(result.lines).toHaveLength(2);
    expect(result.lines.find((line) => line.actor === 'SUPORTE')?.amount).toBe(169.83);
    expect(result.lines.find((line) => line.actor === 'GESTOR')?.amount).toBe(29.97);
    expect(closesWithBase(result)).toBe(true);
  });

  it('recusa período sem licença quitada (base zero)', () => {
    expect(computeDistribution({ period: '2026-12', rules: RULES, contributions: [] })).toMatchObject({
      ok: false,
      reason: expect.stringContaining('nada a apurar'),
    });
  });

  it('a taxa de R$ 2,00 nunca entra na base (D-24)', () => {
    const result = computeDistribution({
      period: '2026-11',
      rules: RULES,
      contributions: [contribution({ amount: 103.9, licenseCount: 1 })],
    });
    expectSuccessfulDistribution(result);
    expect(result.baseAmount).toBe(103.9);
    expect(result.lines.reduce((sum, line) => sum + line.amount, 0)).toBe(103.9);
  });
});
