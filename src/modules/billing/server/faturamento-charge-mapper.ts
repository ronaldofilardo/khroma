import { toNumber } from '@/modules/billing/server/amount';
import { resolveChargeKind } from '@/modules/billing/domain/faturamento-summary-rules';
import { isActivationCharge } from '@/modules/billing/domain/activation-charge-rules';
import {
  canConfirmPayment,
  canSendBoleto,
  resolveActivationStep,
} from '@/modules/billing/domain/activation-workflow-rules';
import type {
  ConsumerChargeItemDto,
  HierarchyCharge,
} from '@/modules/billing/domain/faturamento-types';

/**
 * Cobranças pagas da conta (P3): a "1ª licença" vem da contagem, nunca da
 * posição na lista — a consulta do painel pode estar filtrada por período.
 * O total exclui a própria cobrança quando ela já está quitada.
 */
export function resolvePriorPaidCharges(
  charge: HierarchyCharge,
  paidCounts: ReadonlyMap<string, number>,
): number {
  const total = paidCounts.get(charge.consumerAccountId) ?? 0;
  return charge.status === 'PAGA' ? Math.max(total - 1, 0) : total;
}

/** DTO da cobrança na hierarquia do painel de faturamento (Etapa do fluxo + ações). */
export function toChargeItemDto(input: {
  readonly charge: HierarchyCharge;
  readonly sequence: number;
  readonly isSuporte: boolean;
  readonly priorPaidChargesCount: number;
}): ConsumerChargeItemDto {
  const { charge, sequence, isSuporte, priorPaidChargesCount } = input;
  const view = {
    status: charge.status,
    boletoSentAt: charge.boletoSentAt,
    integratorReportedPaidAt: charge.integratorReportedPaidAt,
    confirmedBy: charge.confirmedBy,
    priorPaidChargesCount,
    split: charge.split,
  };
  const isActivation = isActivationCharge({ priorPaidChargesCount, split: charge.split });

  return {
    id: charge.id,
    period: charge.period,
    dueDate: charge.dueDate,
    totalAmount: toNumber(charge.totalAmount),
    channel: charge.channel,
    status: charge.status,
    type: resolveChargeKind(sequence),
    split: charge.split,
    hasComodato: Array.isArray(charge.items) && charge.items.length > 0,
    paidAt: charge.paidAt,
    confirmedBy: charge.confirmedBy,
    confirmationReason: isSuporte ? charge.confirmationReason : null,
    activationStep: isActivation ? resolveActivationStep(view) : null,
    boletoSentAt: charge.boletoSentAt,
    integratorReportedPaidAt: charge.integratorReportedPaidAt,
    canSendBoleto: isSuporte && canSendBoleto(view),
    canConfirmPayment: isSuporte && canConfirmPayment(view),
  };
}
