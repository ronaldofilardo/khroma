import { describe, expect, it } from 'vitest';
import { validateParticipations, type ParticipationRule } from './distribution-rules';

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

describe('validateParticipations (D-22)', () => {
  it('recusa produto sem participação aprovada', () => {
    expect(validateParticipations([])).toMatchObject({
      ok: false,
      reason: expect.stringContaining('Nenhuma participação'),
    });
  });

  it('exige o SUPORTE cadastrado', () => {
    expect(validateParticipations([SPE, GESTOR])).toMatchObject({
      ok: false,
      reason: expect.stringContaining('SUPORTE'),
    });
  });

  it('recusa soma diferente de 100%', () => {
    expect(validateParticipations([SUPORTE, { ...SPE, sharePercent: 20 }, GESTOR])).toMatchObject({
      ok: false,
      reason: expect.stringContaining('95.00%'),
    });
  });

  it('recusa ator duplicado', () => {
    expect(validateParticipations([SUPORTE, SUPORTE, SPE, GESTOR])).toMatchObject({
      ok: false,
      reason: expect.stringContaining('duplicada'),
    });
  });

  it('recusa percentual zerado', () => {
    expect(validateParticipations([SUPORTE, { ...SPE, sharePercent: 0 }, GESTOR])).toMatchObject({
      ok: false,
      reason: expect.stringContaining('maior que zero'),
    });
  });

  it('aceita soma exata de 100%', () => {
    expect(validateParticipations(RULES).ok).toBe(true);
  });
});
