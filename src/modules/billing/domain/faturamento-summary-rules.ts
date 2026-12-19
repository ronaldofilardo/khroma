import type {
  ChargeKindType,
  FaturamentoHealthSummary,
} from './faturamento-types';

export function resolveChargeKind(sequence: number): ChargeKindType {
  if (sequence <= 1) return 'ATIVACAO';
  if (sequence === 2) return 'MENSALIDADE';
  return 'RECORRENTE';
}

export function computeHealthSummary(input: {
  readonly charges: readonly { readonly status: string; readonly totalAmount: number }[];
  readonly contractServices: readonly { readonly activationStatus: string }[];
}): FaturamentoHealthSummary {
  let totalBilled = 0;
  let totalReceived = 0;
  let totalOverdue = 0;

  for (const charge of input.charges) {
    totalBilled += charge.totalAmount;
    if (charge.status === 'PAGA') totalReceived += charge.totalAmount;
    if (charge.status === 'VENCIDA') totalOverdue += charge.totalAmount;
  }

  let waitingActivationCount = 0;
  let activatedCount = 0;
  let blockedCount = 0;
  let deactivatedCount = 0;

  for (const service of input.contractServices) {
    if (
      service.activationStatus === 'AGUARDANDO_PAGAMENTO' ||
      service.activationStatus === 'AGUARDANDO_LOCALIZACAO'
    ) waitingActivationCount++;
    else if (service.activationStatus === 'ATIVO') activatedCount++;
    else if (service.activationStatus === 'BLOQUEADO') blockedCount++;
    else if (service.activationStatus === 'DESATIVADO') deactivatedCount++;
  }

  return {
    totalBilled: Math.round(totalBilled * 100) / 100,
    totalReceived: Math.round(totalReceived * 100) / 100,
    totalOverdue: Math.round(totalOverdue * 100) / 100,
    waitingActivationCount,
    activatedCount,
    blockedCount,
    deactivatedCount,
  };
}
