export type ManagerOrgSnapshot = {
  readonly managerId?: string | null;
  readonly manager?: {
    readonly id: string;
    readonly name: string;
    readonly isDistributor: boolean;
  } | null;
};

export type DestinationResolution = {
  readonly destination: 'GESTOR_DISTRIBUIDOR' | 'SUPORTE_CENTRAL';
  readonly targetOrgId: string | null;
  readonly targetName: string;
};

export function resolveEquipmentRequestDestination(org: ManagerOrgSnapshot): DestinationResolution {
  if (org.manager && org.manager.isDistributor) {
    return {
      destination: 'GESTOR_DISTRIBUIDOR',
      targetOrgId: org.manager.id,
      targetName: `Gestor Distribuidor (${org.manager.name})`,
    };
  }

  return {
    destination: 'SUPORTE_CENTRAL',
    targetOrgId: null,
    targetName: 'Suporte Central Khroma',
  };
}

export function validateEquipmentRequestInput(quantity: number): { readonly valid: boolean; readonly error?: string } {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    return { valid: false, error: 'A quantidade solicitada deve ser um número inteiro positivo maior que zero.' };
  }
  if (quantity > 100) {
    return { valid: false, error: 'O limite máximo por pedido de remessa é de 100 unidades.' };
  }
  return { valid: true };
}

export function canResolveEquipmentRequest(
  request: {
    readonly destination: string;
    readonly targetOrgId: string | null;
    readonly requesterOrgId: string;
    readonly status: string;
  },
  actor: { readonly organizationId: string; readonly role: string },
  targetStatus: 'ATENDIDO' | 'RECUSADO' | 'CANCELADO',
): boolean {
  if (request.status !== 'PENDENTE') return false;
  if (targetStatus === 'CANCELADO') {
    return actor.organizationId === request.requesterOrgId || actor.role === 'SUPORTE';
  }
  if (actor.role === 'SUPORTE') return true;
  return request.destination === 'GESTOR_DISTRIBUIDOR' && actor.organizationId === request.targetOrgId;
}
