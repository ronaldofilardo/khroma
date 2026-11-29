import { describe, expect, it } from 'vitest';
import {
  closesWithBase,
  computeDistribution,
  type BaseContribution,
  type DistributionComputation,
  type ParticipationRule,
} from './distribution-rules';

const SUPORTE: ParticipationRule = { actor: 'SUPORTE', role: 'Operadora', sharePercent: 60 };
const SPE: ParticipationRule = {
  actor: 'SPE',
  role: 'SPE',
  sharePercent: 25,
  companyId: '11111111-1111-1111-1111-111111111111',
  label: 'SPE Vigilância',
};
const GESTOR: ParticipationRule = { actor: 'GESTOR', role: 'Gestor de carteira', sharePercent: 15 };
const RULES = [SUPORTE, SPE, GESTOR];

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

describe('computeDistribution — base, carteira e fechamento (Sprint I)', () => {
  it('distribui a base do produto entre os três atores', () => {
    const result = computeDistribution({
      period: '2026-11',
      rules: RULES,
      contributions: [
        contribution({ managerId: 'g1', managerName: 'Gestor Alfa', amount: 199.8, licenseCount: 2 }),
      ],
    });
    expectSuccessfulDistribution(result);

    expect(result.baseAmount).toBe(199.8);
    expect(result.licenseCount).toBe(2);
    expect(result.reportCount).toBe(1);
    expect(result.lines).toHaveLength(3);

    const [suporte, spe, gestor] = result.lines;
    expect(suporte).toMatchObject({ actor: 'SUPORTE', amount: 119.88 });
    expect(spe).toMatchObject({
      actorCompanyId: '11111111-1111-1111-1111-111111111111',
      amount: 49.95,
    });
    expect(gestor).toMatchObject({ actorOrgId: 'g1', amount: 29.97 });
    expect(closesWithBase(result)).toBe(true);
  });

  it('calcula cada gestor sobre a base da SUA carteira regional', () => {
    const result = computeDistribution({
      period: '2026-11',
      rules: RULES,
      contributions: [
        contribution({ managerId: 'g1', managerName: 'Gestor Alfa', amount: 120, licenseCount: 2 }),
        contribution({ managerId: 'g2', managerName: 'Gestor Beta', amount: 79.8, licenseCount: 1 }),
      ],
    });
    expectSuccessfulDistribution(result);

    const gestores = result.lines.filter((line) => line.actor === 'GESTOR');
    expect(gestores).toHaveLength(2);
    expect(gestores.find((line) => line.actorOrgId === 'g1')?.amount).toBe(18);
    expect(gestores.find((line) => line.actorOrgId === 'g2')?.amount).toBe(11.97);
    expect(gestores.find((line) => line.actorOrgId === 'g1')?.baseAmount).toBe(120);
    expect(closesWithBase(result)).toBe(true);
  });

  it('manda a base em custódia (sem gestor) para o SUPORTE — D-04', () => {
    const result = computeDistribution({
      period: '2026-11',
      rules: RULES,
      contributions: [
        contribution({ managerId: null, amount: 100, licenseCount: 1 }),
        contribution({ managerId: 'g1', managerName: 'Gestor Alfa', amount: 99.8, licenseCount: 1 }),
      ],
    });
    expectSuccessfulDistribution(result);

    const suporte = result.lines.find((line) => line.actor === 'SUPORTE');
    const spe = result.lines.find((line) => line.actor === 'SPE');
    expect(spe?.amount).toBe(49.95);
    expect(suporte?.amount).toBe(134.88);
    expect(closesWithBase(result)).toBe(true);
  });
});
