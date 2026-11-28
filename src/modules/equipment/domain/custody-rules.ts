export type OrganizationSnapshot = {
  readonly id: string;
  readonly isDistributor: boolean;
  readonly managerId?: string | null;
};

export function assertCanReceiveAsDistributor(org: OrganizationSnapshot): void {
  if (!org.isDistributor) {
    throw new Error('Apenas Gestores homologados como Distribuidores podem receber remessas de hardware.');
  }
}

export function assertCanDispatchToIntegrator(
  integratorOrg: OrganizationSnapshot,
  gestorOrgId: string,
): void {
  if (integratorOrg.managerId !== gestorOrgId) {
    throw new Error('O integrador de destino deve pertencer obrigatoriamente à sua carteira de distribuição.');
  }
}

export function validateReceiptTransition(
  currentStatus: string,
  targetStage: 'GESTOR' | 'INTEGRADOR',
): { readonly valid: boolean; readonly nextStatus: string; readonly error?: string } {
  if (targetStage === 'GESTOR') {
    if (currentStatus !== 'EM_TRANSITO_GESTOR') {
      return { valid: false, nextStatus: currentStatus, error: 'O equipamento não está em trânsito para o Distribuidor.' };
    }
    return { valid: true, nextStatus: 'ESTOQUE_GESTOR' };
  }

  if (currentStatus !== 'EM_TRANSITO_INTEGRADOR') {
    return { valid: false, nextStatus: currentStatus, error: 'O equipamento não está em trânsito para o Integrador.' };
  }
  return { valid: true, nextStatus: 'CONSIGNADO_INTEGRADOR' };
}

export function validateReturnTransition(
  currentStatus: string,
): { readonly valid: boolean; readonly nextStatus: string; readonly error?: string } {
  const allowed = ['INSTALADO', 'CONSIGNADO_INTEGRADOR', 'ESTOQUE_INTEGRADOR'];
  if (!allowed.includes(currentStatus)) {
    return { valid: false, nextStatus: currentStatus, error: 'Apenas equipamentos instalados ou com integrador podem ser devolvidos.' };
  }
  return { valid: true, nextStatus: 'ESTOQUE_GESTOR' };
}
