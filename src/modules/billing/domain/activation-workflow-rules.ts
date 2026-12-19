import { isActivationCharge, isOpenCharge } from './activation-charge-rules';

/**
 * Fluxo manual da 1ª licença (temporário até a automação via Asaas):
 * 1. SOLICITAÇÃO   — o integrador liga o ativo e a cobrança nasce sem boleto;
 * 2. BOLETO ENVIADO — o SUPORTE envia o boleto e define o vencimento;
 * 3. PAGO INFORMADO — o integrador relata o pagamento (nada é quitado aqui);
 * 4. ATIVO         — o SUPORTE confirma: quita a cobrança e libera a licença.
 *
 * Domínio puro (R-05): nada de Prisma, UI ou servidor.
 */

export type ActivationWorkflowStep =
  | 'SOLICITACAO'
  | 'BOLETO_ENVIADO'
  | 'PAGO_INFORMADO'
  | 'ATIVO';

export type ActivationChargeView = {
  readonly status: string;
  readonly boletoSentAt: Date | null;
  readonly integratorReportedPaidAt: Date | null;
  readonly confirmedBy: string | null;
  readonly priorPaidChargesCount: number;
  readonly split?: string;
  readonly pendingLocationItemsCount?: number;
};

function isActivation(input: ActivationChargeView): boolean {
  return isActivationCharge({
    priorPaidChargesCount: input.priorPaidChargesCount,
    split: input.split,
  });
}

/**
 * Etapa atual da cobrança inicial de ativação. `null` quando a cobrança saiu
 * do fluxo (cancelada ou estornada). Cobrança quitada sem confirmação do
 * SUPORTE continua em `PAGO_INFORMADO`: o dinheiro entrou, a licença não.
 */
export function resolveActivationStep(
  input: ActivationChargeView,
): ActivationWorkflowStep | null {
  if (isOpenCharge(input.status)) {
    if (input.integratorReportedPaidAt !== null) return 'PAGO_INFORMADO';
    if (input.boletoSentAt !== null) return 'BOLETO_ENVIADO';
    return 'SOLICITACAO';
  }
  if (input.status === 'PAGA') {
    return input.confirmedBy === null ? 'PAGO_INFORMADO' : 'ATIVO';
  }
  return null;
}

/** Etapa 1 → 2: envio do boleto é exclusivo do SUPORTE e uma única vez. */
export function canSendBoleto(input: ActivationChargeView): boolean {
  return (
    isActivation(input) &&
    isOpenCharge(input.status) &&
    input.boletoSentAt === null
  );
}

/** Etapa 2 → 3: só o integrador relata o recebimento, e apenas uma vez. */
export function canReportPayment(input: ActivationChargeView): boolean {
  return (
    isActivation(input) &&
    isOpenCharge(input.status) &&
    input.boletoSentAt !== null &&
    input.integratorReportedPaidAt === null
  );
}

/**
 * Etapa 3 → 4: o SUPORTE quita e ativa. Em aberto exige o relato do
 * integrador; quando o gateway já quitou sem ativar (P2) basta a
 * confirmação pendente do SUPORTE.
 */
export function canConfirmPayment(input: ActivationChargeView): boolean {
  if (!isActivation(input)) return false;
  if (isOpenCharge(input.status)) {
    return input.boletoSentAt !== null && input.integratorReportedPaidAt !== null;
  }
  return input.status === 'PAGA' && (input.confirmedBy === null || (input.pendingLocationItemsCount ?? 0) > 0);
}
