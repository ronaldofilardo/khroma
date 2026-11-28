import { describe, expect, it } from 'vitest';
import {
  canTransitionRun,
  closesWithBase,
  computeDistribution,
  getTransitionError,
  validateParticipations,
  type BaseContribution,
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

describe('validateParticipations (D-22)', () => {
  it('recusa produto sem participação aprovada', () => {
    const result = validateParticipations([]);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain('Nenhuma participação');
  });

  it('exige o SUPORTE cadastrado', () => {
    const result = validateParticipations([SPE, GESTOR]);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain('SUPORTE');
  });

  it('recusa soma diferente de 100%', () => {
    const result = validateParticipations([
      SUPORTE,
      { ...SPE, sharePercent: 20 },
      GESTOR,
    ]);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain('95.00%');
  });

  it('recusa ator duplicado', () => {
    const result = validateParticipations([SUPORTE, SUPORTE, SPE, GESTOR]);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain('duplicada');
  });

  it('recusa percentual zerado', () => {
    const result = validateParticipations([SUPORTE, { ...SPE, sharePercent: 0 }, GESTOR]);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain('maior que zero');
  });

  it('aceita soma exata de 100%', () => {
    expect(validateParticipations(RULES).ok).toBe(true);
  });
});

describe('computeDistribution — base, carteira e fechamento (Sprint I)', () => {
  it('distribui a base do produto entre os três atores', () => {
    const result = computeDistribution({
      period: '2026-11',
      rules: RULES,
      contributions: [
        contribution({ managerId: 'g1', managerName: 'Gestor Alfa', amount: 199.8, licenseCount: 2 }),
      ],
    });
    expect('reason' in result).toBe(false);
    if ('reason' in result) return;

    expect(result.baseAmount).toBe(199.8);
    expect(result.licenseCount).toBe(2);
    expect(result.reportCount).toBe(1);
    expect(result.lines).toHaveLength(3);

    const [suporte, spe, gestor] = result.lines;
    expect(suporte?.actor).toBe('SUPORTE');
    expect(suporte?.amount).toBe(119.88); // 60% da base
    expect(spe?.actorCompanyId).toBe('11111111-1111-1111-1111-111111111111');
    expect(spe?.amount).toBe(49.95); // 25% da base
    expect(gestor?.actorOrgId).toBe('g1');
    expect(gestor?.amount).toBe(29.97); // 15% da base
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
    expect('reason' in result).toBe(false);
    if ('reason' in result) return;

    const gestores = result.lines.filter((line) => line.actor === 'GESTOR');
    expect(gestores).toHaveLength(2);
    expect(gestores.find((line) => line.actorOrgId === 'g1')?.amount).toBe(18); // 15% de 120
    expect(gestores.find((line) => line.actorOrgId === 'g2')?.amount).toBe(11.97); // 15% de 79.80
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
    expect('reason' in result).toBe(false);
    if ('reason' in result) return;

    const suporte = result.lines.find((line) => line.actor === 'SUPORTE');
    const spe = result.lines.find((line) => line.actor === 'SPE');
    expect(spe?.amount).toBe(49.95);
    // 60% (119.88) + 15% da base em custódia (15.00) = 134.88
    expect(suporte?.amount).toBe(134.88);
    expect(closesWithBase(result)).toBe(true);
  });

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
    expect('reason' in result).toBe(false);
    if ('reason' in result) return;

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
    expect('reason' in result).toBe(false);
    if ('reason' in result) return;

    expect(result.lines).toHaveLength(2);
    expect(result.lines.find((line) => line.actor === 'SUPORTE')?.amount).toBe(169.83);
    expect(result.lines.find((line) => line.actor === 'GESTOR')?.amount).toBe(29.97);
    expect(closesWithBase(result)).toBe(true);
  });

  it('recusa período sem licença quitada (base zero)', () => {
    const result = computeDistribution({ period: '2026-12', rules: RULES, contributions: [] });
    expect('reason' in result).toBe(true);
    if ('reason' in result) expect(result.reason).toContain('nada a apurar');
  });

  it('a taxa de R$ 2,00 nunca entra na base (D-24)', () => {
    // A base recebe apenas as linhas LICENSE; a linha FEE não é contribuição.
    const result = computeDistribution({
      period: '2026-11',
      rules: RULES,
      contributions: [contribution({ amount: 103.9, licenseCount: 1 })],
    });
    expect('reason' in result).toBe(false);
    if ('reason' in result) return;
    expect(result.baseAmount).toBe(103.9);
    expect(result.lines.reduce((sum, line) => sum + line.amount, 0)).toBe(103.9);
  });
});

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
