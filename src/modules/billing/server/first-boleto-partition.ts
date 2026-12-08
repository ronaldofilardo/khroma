import type { FaturableAccount } from './faturable';
import { sumAmounts } from '@/modules/billing/domain/billing-rules';
import type { ChargeSplitKind } from '@/modules/billing/domain/charge-split';

export type ChargeGroup = {
  readonly split: ChargeSplitKind;
  readonly items: FaturableAccount['items'];
  readonly prices: number[];
  readonly monthlyTotal: number;
};

/** Divide os itens faturaveis da conta em grupos (equipamentos vs serviços). */
export function partitionBySplit(
  account: FaturableAccount,
  split: boolean,
): readonly ChargeGroup[] {
  if (!split) {
    return [{ split: 'UNICO', items: account.items, prices: account.prices, monthlyTotal: account.monthlyTotal }];
  }

  const equipmentItems: FaturableAccount['items'][number][] = [];
  const equipmentPrices: number[] = [];
  const serviceItems: FaturableAccount['items'][number][] = [];
  const servicePrices: number[] = [];
  account.items.forEach((asset, index) => {
    const price = account.prices[index] ?? 0;
    if (asset.product.isHardware === true) {
      equipmentItems.push(asset);
      equipmentPrices.push(price);
    } else {
      serviceItems.push(asset);
      servicePrices.push(price);
    }
  });

  const groups: ChargeGroup[] = [];
  if (equipmentItems.length > 0) {
    groups.push({
      split: 'EQUIPAMENTO',
      items: equipmentItems,
      prices: equipmentPrices,
      monthlyTotal: sumAmounts(equipmentPrices),
    });
  }
  if (serviceItems.length > 0) {
    groups.push({
      split: 'SERVICO',
      items: serviceItems,
      prices: servicePrices,
      monthlyTotal: sumAmounts(servicePrices),
    });
  }
  return groups;
}
