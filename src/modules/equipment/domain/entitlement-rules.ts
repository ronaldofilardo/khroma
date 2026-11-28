import type { EntitlementEvaluationInput, EntitlementSignal } from './entitlement-types';

export function evaluateEntitlementSignal(
  input: EntitlementEvaluationInput,
): EntitlementSignal {
  const evaluatedAt = new Date().toISOString();
  const buildSignal = (
    authorized: boolean,
    status: EntitlementSignal['status'],
    action: EntitlementSignal['actionForPartner'],
    reason: string,
  ): EntitlementSignal => ({
    serialNumber: input.serialNumber,
    authorized,
    status,
    actionForPartner: action,
    reason,
    evaluatedAt,
  });

  if (!input.equipmentFound) {
    return buildSignal(false, 'HARDWARE_NOT_FOUND', 'STREAMING_TERMINATED', 'Equipamento não cadastrado no inventário central Khroma.');
  }
  if (input.equipmentStatus === 'RMA_DEFEITO' || input.equipmentStatus === 'BAIXADO') {
    return buildSignal(false, 'HARDWARE_INACTIVE', 'STREAMING_TERMINATED', 'Equipamento baixado por RMA ou descarte físico.');
  }
  if (input.itemStatus === 'DESLIGADO') {
    return buildSignal(false, 'MANUALLY_DISABLED', 'STREAMING_TERMINATED', 'Serviço desabilitado manualmente pelo integrador.');
  }
  if (input.hasIntegratorBlock) {
    return buildSignal(false, 'INTEGRATOR_DEFAULT', 'STREAMING_TERMINATED', 'Integrador em inadimplência no fechamento mensal Khroma.');
  }
  if (input.hasConsumerBlock) {
    return buildSignal(false, 'CONSUMER_DEFAULT', 'STREAMING_TERMINATED', 'Consumidor final com fatura em atraso além da tolerância.');
  }

  return buildSignal(true, 'ACTIVE', 'STREAMING_ALLOWED', 'Comodato regular e licença de monitoramento MON01 ativa.');
}
