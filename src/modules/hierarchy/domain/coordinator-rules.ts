export type CoordinatorTargetEligibility = {
  readonly organizationExists: boolean;
  readonly isPartnerKind: boolean;
  readonly isNotDeleted: boolean;
  readonly isManagerOrg: boolean;
  readonly hasActiveManager: boolean;
};

/**
 * Validação de vinculação de Coordenador:
 * O papel COORDENADOR é membro exclusivo da equipe do Gestor.
 * Deve pertencer a uma organização parceira sem Gestor acima (managerId null)
 * e que possua ao menos um titular ativo com papel GESTOR.
 */
export function getCoordinatorValidationError(
  input: CoordinatorTargetEligibility,
): string | null {
  if (!input.organizationExists || !input.isNotDeleted) {
    return 'Organização do Gestor não encontrada.';
  }
  if (!input.isPartnerKind) {
    return 'Organização do Gestor deve ser do tipo parceira.';
  }
  if (!input.isManagerOrg || !input.hasActiveManager) {
    return 'A organização selecionada não possui um Gestor titular ativo.';
  }
  return null;
}
