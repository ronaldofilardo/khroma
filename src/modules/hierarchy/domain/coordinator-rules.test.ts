import { describe, expect, it } from 'vitest';
import { getCoordinatorValidationError } from './coordinator-rules';
import { scopeFromRole } from '@/server/session';

describe('coordinator-rules (Validação do Coordenador e Escopo)', () => {
  const validManagerOrg = {
    organizationExists: true,
    isPartnerKind: true,
    isNotDeleted: true,
    isManagerOrg: true,
    hasActiveManager: true,
  };

  it('aceita organização parceira válida com Gestor titular ativo', () => {
    expect(getCoordinatorValidationError(validManagerOrg)).toBeNull();
  });

  it('recusa organização inexistente ou deletada', () => {
    expect(
      getCoordinatorValidationError({ ...validManagerOrg, organizationExists: false }),
    ).toBe('Organização do Gestor não encontrada.');
    expect(
      getCoordinatorValidationError({ ...validManagerOrg, isNotDeleted: false }),
    ).toBe('Organização do Gestor não encontrada.');
  });

  it('recusa organização que não é do tipo parceira', () => {
    expect(
      getCoordinatorValidationError({ ...validManagerOrg, isPartnerKind: false }),
    ).toBe('Organização do Gestor deve ser do tipo parceira.');
  });

  it('recusa organização sem Gestor titular ativo ou que possui Gestor acima', () => {
    expect(
      getCoordinatorValidationError({ ...validManagerOrg, hasActiveManager: false }),
    ).toBe('A organização selecionada não possui um Gestor titular ativo.');
    expect(
      getCoordinatorValidationError({ ...validManagerOrg, isManagerOrg: false }),
    ).toBe('A organização selecionada não possui um Gestor titular ativo.');
  });

  it('scopeFromRole mantém COORDENADOR em escopo isolado', () => {
    expect(scopeFromRole('COORDENADOR')).toBe('COORDENADOR');
  });
});
