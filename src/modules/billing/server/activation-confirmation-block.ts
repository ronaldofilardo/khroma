import { isActivationCharge } from '@/modules/billing/domain/activation-charge-rules';

/**
 * Etapa 4 do fluxo manual da 1ª licença: motiva o bloqueio da confirmação
 * na ordem das etapas, para a mensagem devolvida ao SUPORTE.
 */

type ConfirmableCharge = {
  readonly status: string;
  readonly boletoSentAt: Date | null;
  readonly integratorReportedPaidAt: Date | null;
  readonly confirmedBy: string | null;
  readonly split?: string;
};

export function getConfirmBlockReason(
  charge: ConfirmableCharge,
  priorPaidChargesCount: number,
  pendingLocationItemsCount = 0,
): string {
  if (!isActivationCharge({ priorPaidChargesCount, split: charge.split })) {
    return 'Esta cobrança não é a cobrança inicial de ativação.';
  }
  if (charge.status === 'CANCELADA' || charge.status === 'ESTORNADA') {
    return 'Cobrança fora do fluxo de ativação.';
  }
  if (charge.status === 'PAGA' && pendingLocationItemsCount === 0) {
    return 'Ativação já confirmada para esta cobrança.';
  }
  if (charge.boletoSentAt === null) return 'Aguardando o envio do boleto pelo SUPORTE.';
  if (charge.integratorReportedPaidAt === null) {
    return 'Aguardando o integrador informar o pagamento.';
  }
  return 'Cobrança fora do fluxo de ativação.';
}
