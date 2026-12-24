import { ValidationError } from '@/server/errors';
type OrganizationSnapshot = {
  readonly id: string;
  readonly isDistributor: boolean;
  readonly managerId?: string | null;
};

export function assertCanReceiveAsDistributor(org: OrganizationSnapshot): void {
  if (!org.isDistributor) {
    throw new ValidationError('Apenas Gestores homologados como Distribuidores podem receber remessas de hardware.');
  }
}

export function assertCanDispatchToIntegrator(
  integratorOrg: OrganizationSnapshot,
  gestorOrgId: string,
): void {
  if (integratorOrg.managerId !== gestorOrgId) {
    throw new ValidationError('O integrador de destino deve pertencer obrigatoriamente à sua carteira de distribuição.');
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
  actorRole: 'SUPORTE' | 'GESTOR' = 'GESTOR',
): { readonly valid: boolean; readonly nextStatus: string; readonly error?: string } {
  const allowed = ['INSTALADO', 'CONSIGNADO_INTEGRADOR', 'RMA_DEFEITO'];
  if (!allowed.includes(currentStatus)) {
    return { valid: false, nextStatus: currentStatus, error: 'Apenas equipamentos instalados, com integrador ou em RMA podem ser recolhidos.' };
  }
  if (currentStatus === 'RMA_DEFEITO') {
    return { valid: true, nextStatus: actorRole === 'SUPORTE' ? 'BAIXADO' : 'RMA_DEFEITO' };
  }
  return { valid: true, nextStatus: actorRole === 'SUPORTE' ? 'EM_ESTOQUE' : 'ESTOQUE_GESTOR' };
}
