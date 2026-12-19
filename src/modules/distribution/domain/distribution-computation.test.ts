import { describe, expect, it } from 'vitest';
import {
  closesWithBase,
  computeDistribution,
  type BaseContribution,
  type DistributionComputation,
  type ParticipationRule,
} from './distribution-rules';

const SUPPLIER_XEQMATE: ParticipationRule = {
  actor: 'FORNECEDOR',
  role: 'XEQMATE',
  sharePercent: 0,
  shareAmount: 15,
};
const SUPPLIER_SIERRA: ParticipationRule = {
  actor: 'FORNECEDOR',
  role: 'SIERRA',
  sharePercent: 0,
  shareAmount: 20,
  companyId: '11111111-1111-1111-1111-111111111111',
  label: 'SIERRA',
};
const FIXED_RULES = [SUPPLIER_XEQMATE, SUPPLIER_SIERRA];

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

describe('computeDistribution — comissão % do Gestor + valores absolutos + Khroma residual', () => {
  it.each([
    { term: '24x', parcel: 100, expectedGestor: 10, expectedKhroma: 55 },
    { term: '36x', parcel: 80, expectedGestor: 8, expectedKhroma: 37 },
    { term: '48x', parcel: 60, expectedGestor: 6, expectedKhroma: 19 },
  ])('aplica 10% do gestor sobre parcela $term e valores absolutos para demais atores', ({ parcel, expectedGestor, expectedKhroma }) => {
    const result = computeDistribution({
      period: '2026-12',
      rules: FIXED_RULES,
      contributions: [
        contribution({ managerId: 'g1', managerName: 'Gestor Alfa', managerCommissionPercent: 10, amount: parcel }),
      ],
    });
    expectSuccess(result);

    expect(result.lines.find((line) => line.actor === 'GESTOR')?.amount).toBe(expectedGestor);
    expect(result.lines.find((line) => line.role === 'XEQMATE')?.amount).toBe(15);
    expect(result.lines.find((line) => line.role === 'SIERRA')?.amount).toBe(20);
    expect(result.lines.find((line) => line.actor === 'SUPORTE')?.amount).toBe(expectedKhroma);
    expect(closesWithBase(result)).toBe(true);
  });

  it('proporcionaliza repasses absolutos na licença pro-rata (effectiveLicenseUnits < 1)', () => {
    const result = computeDistribution({
      period: '2026-12',
      rules: FIXED_RULES,
      contributions: [
        contribution({
          managerId: 'g1',
          managerName: 'Gestor Alfa',
          managerCommissionPercent: 10,
          licenseCount: 1,
          effectiveLicenseUnits: 0.5,
          amount: 50,
        }),
      ],
    });
    expectSuccess(result);

    expect(result.lines.find((line) => line.actor === 'GESTOR')?.amount).toBe(5);
    expect(result.lines.find((line) => line.role === 'XEQMATE')?.amount).toBe(7.5);
    expect(result.lines.find((line) => line.role === 'SIERRA')?.amount).toBe(10);
    expect(result.lines.find((line) => line.actor === 'SUPORTE')?.amount).toBe(27.5);
    expect(closesWithBase(result)).toBe(true);
  });

  it('manda custódia (sem gestor) integralmente para o saldo residual da Khroma', () => {
    const result = computeDistribution({
      period: '2026-12',
      rules: [SUPPLIER_XEQMATE],
      contributions: [
        contribution({ managerId: null, amount: 100, licenseCount: 1 }),
        contribution({ managerId: 'g1', managerName: 'Gestor Alfa', managerCommissionPercent: 10, amount: 100, licenseCount: 1 }),
      ],
    });
    expectSuccess(result);

    expect(result.lines.find((line) => line.actor === 'GESTOR')?.amount).toBe(10);
    expect(result.lines.find((line) => line.role === 'XEQMATE')?.amount).toBe(30);
    expect(result.lines.find((line) => line.actor === 'SUPORTE')?.amount).toBe(160);
    expect(closesWithBase(result)).toBe(true);
  });
});
