import type { AccountDto } from '@/app/painel/consumidores/dto';
import { isNonBillableThirdPartyHardware } from '@/modules/contracts/domain/third-party-hardware';
import { sumAmounts } from '@/modules/billing/domain/billing-rules';

export type FirstBoletoTotals = {
  readonly equipment: number;
  readonly services: number;
  readonly crm: number;
  readonly total: number;
};

/** Calcula totais do 1º boleto incluindo a licença CRM/App (KMS-0101) quando há uso ativo. */
export function computeFirstBoletoTotals(account: AccountDto): FirstBoletoTotals {
  const billable = account.items.filter(
    (asset) =>
      asset.status === 'LIGADO' &&
      asset.productActive &&
      asset.parentIsActive &&
      asset.currentPrice !== null &&
      !isNonBillableThirdPartyHardware(asset),
  );
  const hasNonCrm = billable.some((asset) => !asset.isSystemManaged);
  if (!hasNonCrm) {
    return { equipment: 0, services: 0, crm: 0, total: 0 };
  }

  return {
    equipment: sumAmounts(billable.filter((asset) => asset.isHardware).map((asset) => asset.currentPrice ?? 0)),
    services: sumAmounts(billable.filter((asset) => !asset.isHardware).map((asset) => asset.currentPrice ?? 0)),
    crm: sumAmounts(billable.filter((asset) => asset.isSystemManaged).map((asset) => asset.currentPrice ?? 0)),
    total: sumAmounts(billable.map((asset) => asset.currentPrice ?? 0)),
  };
}
