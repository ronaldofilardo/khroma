import type { FaturableAccount } from './faturable';
import { sumAmounts } from '@/modules/billing/domain/billing-rules';
import type { ChargeSplitKind } from '@/modules/billing/domain/charge-split';

export type ChargeGroup = {
  readonly split: ChargeSplitKind;
  readonly items: FaturableAccount['items'];
  readonly prices: number[];
  readonly monthlyTotal: number;
};

/**
 * Seleciona apenas os serviços para cobrança de ativação (D10):
 * hardware é cobrado exclusivamente via ComodatoCharge.
 */
export function partitionBySplit(
  account: FaturableAccount,
): readonly ChargeGroup[] {
  const serviceItems: FaturableAccount['items'][number][] = [];
  const servicePrices: number[] = [];

  account.items.forEach((asset, index) => {
    if (asset.product.isHardware === true) return;
    serviceItems.push(asset);
    servicePrices.push(account.prices[index] ?? 0);
  });

  if (serviceItems.length === 0) return [];
  return [
    {
      split: 'SERVICO',
      items: serviceItems,
      prices: servicePrices,
      monthlyTotal: sumAmounts(servicePrices),
    },
  ];
}
