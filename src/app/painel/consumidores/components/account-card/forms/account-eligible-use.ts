import type { AccountDto } from '@/app/painel/consumidores/dto';
import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';
import { isNonBillableThirdPartyHardware } from '@/modules/contracts/domain/third-party-hardware';

/** A conta já possui uso elegível: item LIGADO com produto ativo fora da licença CRM básica. */
export function accountHasEligibleUse(account: AccountDto): boolean {
  return account.items.some(
    (currentAsset) =>
      currentAsset.status === 'LIGADO' &&
      currentAsset.productActive &&
      !isNonBillableThirdPartyHardware(currentAsset) &&
      currentAsset.productCode !== CRM_APP_SERVICE_CODE &&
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
