import type { AccountDto } from '@/app/painel/consumidores/dto';
import { isNonBillableThirdPartyHardware } from '@/modules/contracts/domain/third-party-hardware';

/** A conta já possui uso elegível: item LIGADO com produto ativo fora da licença CRM básica. */
export function accountHasEligibleUse(account: AccountDto): boolean {
  return account.items.some(
    (currentAsset) =>
      currentAsset.status === 'LIGADO' &&
      currentAsset.productActive &&
      !isNonBillableThirdPartyHardware(currentAsset) &&
      currentAsset.productCode !== 'KMS-0101' &&
      (currentAsset.parentItemId === null ||
        account.items.some(
          (parentAsset) =>
            parentAsset.id === currentAsset.parentItemId &&
            parentAsset.isHardware &&
            parentAsset.status === 'LIGADO' &&
            parentAsset.productActive,
        )),
  );
}
