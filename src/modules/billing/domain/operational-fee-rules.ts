export const OPERATIONAL_FEE_AMOUNT = 2;

export type ChargeChannelKind = 'ASAAS' | 'OWN';

/** Taxa operacional: só em canal Asaas, paga pelo consumidor (Sprint E). */
export function getOperationalFee(channel: ChargeChannelKind): number {
  return channel === 'ASAAS' ? OPERATIONAL_FEE_AMOUNT : 0;
}
