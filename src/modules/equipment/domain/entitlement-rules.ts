import type {
  EntitlementAction,
  EntitlementEvaluationInput,
  EntitlementSignal,
  EntitlementSignalStatus,
} from './entitlement-types';

const SIGNAL_TTL_MS = 60 * 60 * 1000;

function createSignal(
  serialNumber: string,
  authorized: boolean,
  status: EntitlementSignalStatus,
  actionForPartner: EntitlementAction,
  reason: string,
  now: Date,
): EntitlementSignal {
  return {
    serialNumber,
    authorized,
    status,
    actionForPartner,
    reason,
    evaluatedAt: now.toISOString(),
    validUntil: new Date(now.getTime() + SIGNAL_TTL_MS).toISOString(),
  };
}

export function evaluateEntitlementSignal(input: EntitlementEvaluationInput): EntitlementSignal {
  const now = new Date();
  const origin = input.hardwareOrigin ?? 'KHROMA';

  if (origin === 'KHROMA') {
    if (!input.equipmentFound) {
      return createSignal(input.serialNumber, false, 'HARDWARE_NOT_FOUND', 'STREAMING_TERMINATED', 'Equipamento não cadastrado no inventário central Khroma.', now);
    }
    if (input.equipmentStatus !== 'INSTALADO') {
      return createSignal(input.serialNumber, false, 'HARDWARE_INACTIVE', 'STREAMING_TERMINATED', 'Equipamento não está instalado em operação (RMA, estoque ou trânsito).', now);
    }
  }

  if (input.hasIntegratorBlock || input.hasComodatoDefault) {
    return createSignal(input.serialNumber, false, 'INTEGRATOR_DEFAULT', 'STREAMING_TERMINATED', 'Integrador em inadimplência no fechamento mensal ou comodato.', now);
  }
  if (input.hasConsumerBlock) {
    return createSignal(input.serialNumber, false, 'CONSUMER_DEFAULT', 'STREAMING_TERMINATED', 'Cliente com fatura em atraso além da tolerância.', now);
  }
  if (input.itemStatus === 'DESLIGADO' || input.activationStatus === 'DESATIVADO') {
    return createSignal(input.serialNumber, false, 'MANUALLY_DISABLED', 'STREAMING_TERMINATED', 'Serviço desabilitado ou desativado no CRM.', now);
  }
  if (input.activationStatus === 'AGUARDANDO_PAGAMENTO') {
    return createSignal(input.serialNumber, false, 'PAYMENT_PENDING', 'STREAMING_TERMINATED', 'Aguardando confirmação de pagamento da 1ª licença.', now);
  }
  if (input.activationStatus === 'AGUARDANDO_LOCALIZACAO') {
    return createSignal(input.serialNumber, false, 'LOCATION_PENDING', 'STREAMING_TERMINATED', 'Aguardando check-in de geolocalização da instalação.', now);
  }
  if (input.activationStatus === 'BLOQUEADO') {
    return createSignal(input.serialNumber, false, 'SERVICE_REVOKED', 'STREAMING_TERMINATED', 'Licença ou serviço bloqueado/revogado no CRM.', now);
  }
  if (input.hasProcessorManualCut) {
    return createSignal(input.serialNumber, false, 'SERVICE_REVOKED', 'STREAMING_TERMINATED', 'Sinal cortado manualmente no painel do Processador/Suporte.', now);
  }

  return createSignal(input.serialNumber, true, 'ACTIVE', 'STREAMING_ALLOWED', 'Comodato e licença regulares; processamento liberado para a XEQMATE.', now);
}
