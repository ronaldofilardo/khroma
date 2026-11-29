/**
 * Filtro de lista de Gestores: organização parceira sem Gestor acima que
 * tenha usuário com papel GESTOR.
 */
export function managerListWhere() {
  return {
    kind: 'PARCEIRA' as const,
    managerId: null,
    deletedAt: null,
    users: { some: { role: 'GESTOR' as const, deletedAt: null } },
  };
}

type TransferEligibility = {
  readonly sameOrganization: boolean;
  readonly originExists: boolean;
  readonly destinationExists: boolean;
  readonly originHasActiveManager: boolean;
  readonly destinationHasActiveManager: boolean;
};

/** Valida origem e destino de uma transferência de carteira. */
export function getTransferValidationError(input: TransferEligibility): string | null {
  if (input.sameOrganization) return 'Gestor de origem e destino devem ser diferentes.';
  if (!input.originExists) return 'Gestor de origem não encontrado.';
  if (!input.destinationExists) return 'Gestor de destino não encontrado.';
  if (!input.originHasActiveManager) return 'Gestor de origem não possui titular ativo.';
  if (!input.destinationHasActiveManager) {
    return 'O Gestor de destino precisa ser um parceiro com titular ativo.';
  }
  return null;
}

type AssignmentEligibility = {
  readonly integratorExists: boolean;
  readonly integratorHasManager: boolean;
  readonly destinationExists: boolean;
  readonly destinationHasActiveManager: boolean;
};

/** Valida a atribuição de um integrador órfão a um Gestor ativo. */
export function getAssignmentValidationError(input: AssignmentEligibility): string | null {
  if (!input.integratorExists) return 'Integrador não encontrado.';
  if (input.integratorHasManager) {
    return 'Integrador já possui Gestor titular. Use a transferência de carteira.';
  }
  if (!input.destinationExists) return 'Gestor de destino não encontrado.';
  if (!input.destinationHasActiveManager) {
    return 'O Gestor de destino precisa ser um parceiro com titular ativo.';
  }
  return null;
}
