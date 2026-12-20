export const OPERATIONAL_FEE_AMOUNT = 2;

export type ChargeChannelKind = 'ASAAS' | 'OWN' | 'INTEGRADOR_ASAAS';

/** Taxa operacional embutida na fatura do cliente: só no canal Asaas da plataforma (Sprint E). */
export function getOperationalFee(channel: ChargeChannelKind): number {
  return channel === 'ASAAS' ? OPERATIONAL_FEE_AMOUNT : 0;
}
