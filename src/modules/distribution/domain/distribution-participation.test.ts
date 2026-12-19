import { describe, expect, it } from 'vitest';
import { validateParticipations, type ParticipationRule } from './distribution-rules';

const XEQMATE: ParticipationRule = {
  actor: 'FORNECEDOR',
  role: 'XEQMATE',
  sharePercent: 0,
  shareAmount: 15,
};
const SIERRA: ParticipationRule = {
  actor: 'FORNECEDOR',
  role: 'SIERRA',
  sharePercent: 0,
  shareAmount: 20,
  companyId: '11111111-1111-1111-1111-111111111111',
  label: 'SIERRA',
};

describe('validateParticipations (nova política absoluta)', () => {
  it('aceita produto sem regras de terceiros (Gestor % + Khroma residual)', () => {
    expect(validateParticipations([])).toEqual({ ok: true, rules: [] });
  });

  it('aceita múltiplos atores Fornecedor com papéis distintos', () => {
    expect(validateParticipations([XEQMATE, SIERRA]).ok).toBe(true);
  });

  it('recusa ator e papel duplicados no mesmo produto', () => {
    expect(validateParticipations([XEQMATE, XEQMATE])).toMatchObject({
      ok: false,
      reason: expect.stringContaining('duplicada'),
    });
  });

  it('recusa repasse Fornecedor negativo', () => {
    expect(validateParticipations([{ ...XEQMATE, shareAmount: -5 }])).toMatchObject({
      ok: false,
      reason: expect.stringContaining('Repasse inválido'),
    });
  });
});
