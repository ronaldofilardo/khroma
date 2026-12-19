import { describe, expect, it } from 'vitest';
import {
  closesWithBase,
  computeDistribution,
  type BaseContribution,
  type DistributionComputation,
  type ParticipationRule,
} from './distribution-rules';

const RULES: ParticipationRule[] = [
  { actor: 'FORNECEDOR', role: 'XEQMATE', sharePercent: 0, shareAmount: 10 },
];

function contribution(partial: Partial<BaseContribution>): BaseContribution {
  return {
    reportId: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    organizationId: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    managerId: null,
    managerName: null,
    managerCommissionPercent: 0,
    licenseCount: 1,
    effectiveLicenseUnits: partial.licenseCount ?? 1,
    amount: 100,
    ...partial,
  };
}

function expectSuccess(
  result: ReturnType<typeof computeDistribution>,
): asserts result is DistributionComputation {
  expect(result).toHaveProperty('lines');
}

describe('computeDistribution edge cases', () => {
  it('recusa quando repasses absolutos e comissões ultrapassam a base', () => {
    const result = computeDistribution({
      period: '2026-12',
      rules: [{ actor: 'FORNECEDOR', role: 'SIERRA', sharePercent: 0, shareAmount: 95 }],
      contributions: [
        contribution({ managerId: 'g1', managerName: 'Gestor Alfa', managerCommissionPercent: 10, amount: 100 }),
      ],
    });
    expect(result).toMatchObject({ ok: false, reason: expect.stringContaining('ultrapassam') });
  });

  it('sem regras de terceiros a base vai para Gestor (%) e Khroma (resíduo)', () => {
    const result = computeDistribution({
      period: '2026-11',
      rules: [],
      contributions: [
        contribution({ managerId: 'g1', managerName: 'Gestor Alfa', managerCommissionPercent: 15, amount: 200 }),
      ],
    });
    expectSuccess(result);

    expect(result.lines).toHaveLength(2);
    expect(result.lines.find((line) => line.actor === 'SUPORTE')?.amount).toBe(170);
    expect(result.lines.find((line) => line.actor === 'GESTOR')?.amount).toBe(30);
    expect(closesWithBase(result)).toBe(true);
  });

  it('recusa período sem licença quitada (base zero)', () => {
    expect(computeDistribution({ period: '2026-12', rules: RULES, contributions: [] })).toMatchObject({
      ok: false,
      reason: expect.stringContaining('nada a apurar'),
    });
  });

  it('calcula cada gestor com seu próprio percentual cadastrado', () => {
    const result = computeDistribution({
      period: '2026-11',
      rules: [],
      contributions: [
        contribution({ managerId: 'g1', managerName: 'Gestor Alfa', managerCommissionPercent: 10, amount: 100 }),
        contribution({ managerId: 'g2', managerName: 'Gestor Beta', managerCommissionPercent: 20, amount: 100 }),
      ],
    });
    expectSuccess(result);

    const gestores = result.lines.filter((line) => line.actor === 'GESTOR');
    expect(gestores.find((line) => line.actorOrgId === 'g1')?.amount).toBe(10);
    expect(gestores.find((line) => line.actorOrgId === 'g2')?.amount).toBe(20);
    expect(result.lines.find((line) => line.actor === 'SUPORTE')?.amount).toBe(170);
    expect(closesWithBase(result)).toBe(true);
  });
});
