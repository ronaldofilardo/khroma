import { describe, expect, it } from 'vitest';
import {
  canCreateActor,
  canTransferPortfolio,
  getAssignmentValidationError,
  getTransferValidationError,
  managerListWhere,
  resolvePaymentConfiguration,
} from './hierarchy-rules';

describe('Hierarchy Domain Rules', () => {
  it('SUPORTE pode criar qualquer nível da hierarquia', () => {
    expect(canCreateActor('SUPORTE', 'GESTOR')).toBe(true);
    expect(canCreateActor('SUPORTE', 'COORDENADOR')).toBe(true);
    expect(canCreateActor('SUPORTE', 'INTEGRADOR')).toBe(true);
    expect(canCreateActor('SUPORTE', 'FUNCIONARIO')).toBe(true);
  });

  it('GESTOR só pode criar COORDENADOR e INTEGRADOR', () => {
    expect(canCreateActor('GESTOR', 'GESTOR')).toBe(false);
    expect(canCreateActor('GESTOR', 'COORDENADOR')).toBe(true);
    expect(canCreateActor('GESTOR', 'INTEGRADOR')).toBe(true);
    expect(canCreateActor('GESTOR', 'FUNCIONARIO')).toBe(false);
  });

  it('COORDENADOR não pode criar novos atores', () => {
    expect(canCreateActor('COORDENADOR', 'GESTOR')).toBe(false);
    expect(canCreateActor('COORDENADOR', 'COORDENADOR')).toBe(false);
    expect(canCreateActor('COORDENADOR', 'INTEGRADOR')).toBe(false);
    expect(canCreateActor('COORDENADOR', 'FUNCIONARIO')).toBe(false);
  });

  it('INTEGRADOR só pode criar FUNCIONARIO', () => {
    expect(canCreateActor('INTEGRADOR', 'GESTOR')).toBe(false);
    expect(canCreateActor('INTEGRADOR', 'COORDENADOR')).toBe(false);
    expect(canCreateActor('INTEGRADOR', 'INTEGRADOR')).toBe(false);
    expect(canCreateActor('INTEGRADOR', 'FUNCIONARIO')).toBe(true);
  });

  it('Apenas SUPORTE pode transferir carteira entre Gestores', () => {
    expect(canTransferPortfolio('SUPORTE')).toBe(true);
    expect(canTransferPortfolio('GESTOR')).toBe(false);
    expect(canTransferPortfolio('INTEGRADOR')).toBe(false);
    expect(canTransferPortfolio('COORDENADOR')).toBe(false);
    expect(canTransferPortfolio('FUNCIONARIO')).toBe(false);
  });

  it('Configuração de pagamento: DIRETO utiliza Asaas e aplica taxa de R$ 2,00', () => {
    const config = resolvePaymentConfiguration('DIRETO');
    expect(config.usesAsaas).toBe(true);
    expect(config.operationalFeeAmount).toBe(2.0);
  });

  it('Configuração de pagamento: VIA_INTEGRADOR não utiliza Asaas e taxa é R$ 0,00', () => {
    const config = resolvePaymentConfiguration('VIA_INTEGRADOR');
    expect(config.usesAsaas).toBe(false);
    expect(config.operationalFeeAmount).toBe(0.0);
  });
});

describe('managerListWhere (F1)', () => {
  it('só retorna organização parceira sem Gestor acima que tenha usuário com papel GESTOR', () => {
    expect(managerListWhere()).toEqual({
      kind: 'PARCEIRA',
      managerId: null,
      deletedAt: null,
      users: { some: { role: 'GESTOR', deletedAt: null } },
    });
  });

  it('não inclui organização sem usuário GESTOR: integrador órfão nunca vira Gestor', () => {
    const where = managerListWhere();
    expect(where.users.some.role).toBe('GESTOR');
    expect(where.managerId).toBeNull();
  });
});

describe('getTransferValidationError (F2)', () => {
  const valid = {
    sameOrganization: false,
    originExists: true,
    destinationExists: true,
    originHasActiveManager: true,
    destinationHasActiveManager: true,
  };

  it('aceita origem e destino distintos, ambos Gestor ativo', () => {
    expect(getTransferValidationError(valid)).toBeNull();
  });

  it('recusa origem igual a destino', () => {
    expect(getTransferValidationError({ ...valid, sameOrganization: true })).toBe(
      'Gestor de origem e destino devem ser diferentes.',
    );
  });

  it('recusa origem ou destino inexistente', () => {
    expect(getTransferValidationError({ ...valid, originExists: false })).toBe(
      'Gestor de origem não encontrado.',
    );
    expect(getTransferValidationError({ ...valid, destinationExists: false })).toBe(
      'Gestor de destino não encontrado.',
    );
  });

  it('recusa lado sem titular ativo — destino não pode ser organização que não é Gestor', () => {
    expect(getTransferValidationError({ ...valid, originHasActiveManager: false })).toBe(
      'Gestor de origem não possui titular ativo.',
    );
    expect(getTransferValidationError({ ...valid, destinationHasActiveManager: false })).toBe(
      'O Gestor de destino precisa ser um parceiro com titular ativo.',
    );
  });
});

describe('getAssignmentValidationError (F9)', () => {
  const valid = {
    integratorExists: true,
    integratorHasManager: false,
    destinationExists: true,
    destinationHasActiveManager: true,
  };

  it('aceita integrador em custódia com destino Gestor ativo', () => {
    expect(getAssignmentValidationError(valid)).toBeNull();
  });

  it('recusa integrador inexistente ou já com Gestor titular', () => {
    expect(getAssignmentValidationError({ ...valid, integratorExists: false })).toBe(
      'Integrador não encontrado.',
    );
    expect(getAssignmentValidationError({ ...valid, integratorHasManager: true })).toBe(
      'Integrador já possui Gestor titular. Use a transferência de carteira.',
    );
  });

  it('recusa destino sem Gestor titular ativo', () => {
    expect(getAssignmentValidationError({ ...valid, destinationExists: false })).toBe(
      'Gestor de destino não encontrado.',
    );
    expect(getAssignmentValidationError({ ...valid, destinationHasActiveManager: false })).toBe(
      'O Gestor de destino precisa ser um parceiro com titular ativo.',
    );
  });
});
