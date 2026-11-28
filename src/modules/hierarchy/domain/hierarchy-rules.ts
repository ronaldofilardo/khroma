import type { UserRole } from '@/server/session';
import type { PaymentFlow } from '@/modules/hierarchy/types';

type HierarchyActorType = 'GESTOR' | 'COORDENADOR' | 'INTEGRADOR' | 'FUNCIONARIO';

/**
 * Filtro de lista de Gestores (F1): só organização parceira sem Gestor acima
 * que tenha usuário com papel GESTOR. Integrador sem Gestor nunca aparece
 * como Gestor em lista, KPI, select ou Visão Geral.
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

/**
 * Validação de transferência de carteira (F2): origem ≠ destino e ambos os
 * lados são Gestor ativo. Retorna a mensagem de erro amigável ou null.
 */
export function getTransferValidationError(input: TransferEligibility): string | null {
  if (input.sameOrganization) {
    return 'Gestor de origem e destino devem ser diferentes.';
  }
  if (!input.originExists) {
    return 'Gestor de origem não encontrado.';
  }
  if (!input.destinationExists) {
    return 'Gestor de destino não encontrado.';
  }
  if (!input.originHasActiveManager) {
    return 'Gestor de origem não possui titular ativo.';
  }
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

/**
 * Validação da atribuição de integrador em custódia (F9): só integrador
 * orfão e só destino com Gestor titular ativo.
 */
export function getAssignmentValidationError(input: AssignmentEligibility): string | null {
  if (!input.integratorExists) {
    return 'Integrador não encontrado.';
  }
  if (input.integratorHasManager) {
    return 'Integrador já possui Gestor titular. Use a transferência de carteira.';
  }
  if (!input.destinationExists) {
    return 'Gestor de destino não encontrado.';
  }
  if (!input.destinationHasActiveManager) {
    return 'O Gestor de destino precisa ser um parceiro com titular ativo.';
  }
  return null;
}

export function canCreateActor(
  creatorRole: UserRole,
  targetType: HierarchyActorType,
): boolean {
  if (creatorRole === 'SUPORTE') {
    return true;
  }
  if (creatorRole === 'GESTOR') {
    return targetType === 'COORDENADOR' || targetType === 'INTEGRADOR';
  }
  if (creatorRole === 'INTEGRADOR') {
    return targetType === 'FUNCIONARIO';
  }
  return false;
}

export function canTransferPortfolio(actorRole: UserRole): boolean {
  return actorRole === 'SUPORTE';
}

export function resolvePaymentConfiguration(paymentFlow: PaymentFlow): {
  paymentFlow: PaymentFlow;
  usesAsaas: boolean;
  operationalFeeAmount: number;
} {
  if (paymentFlow === 'DIRETO') {
    return {
      paymentFlow: 'DIRETO',
      usesAsaas: true,
      operationalFeeAmount: 2.0,
    };
  }
  return {
    paymentFlow: 'VIA_INTEGRADOR',
    usesAsaas: false,
    operationalFeeAmount: 0.0,
  };
}
