import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';
import { isNonBillableThirdPartyHardware } from '@/modules/contracts/domain/third-party-hardware';

type EligibleLicenseItem = {
  readonly status: 'LIGADO' | 'DESLIGADO';
  readonly parentItemId?: string | null;
  readonly equipmentKitId?: string | null;
  readonly product: {
    readonly code: string;
    readonly active: boolean;
    readonly isHardware?: boolean;
    readonly hasComodato?: boolean;
  };
};

function isKitSharedServiceEligible(
  asset: EligibleLicenseItem,
  items: readonly EligibleLicenseItem[],
): boolean {
  if (!asset.equipmentKitId || asset.parentItemId || asset.product.isHardware !== false) {
    return true;
  }
  return items.some(
    (other) =>
      other.equipmentKitId === asset.equipmentKitId &&
      other.status === 'LIGADO' &&
      other.product.active &&
      other.product.isHardware === true,
  );
}

export function filterEligibleLicenseItems<T extends EligibleLicenseItem>(
  items: readonly T[],
): T[] {
  const nonCrmEligible = items.filter(
    (asset) =>
      asset.status === 'LIGADO' &&
      asset.product.active &&
      !isNonBillableThirdPartyHardware(asset.product) &&
      asset.product.code !== CRM_APP_SERVICE_CODE &&
      isKitSharedServiceEligible(asset, items),
  );
  if (nonCrmEligible.length === 0) return [];

  return items.filter(
    (asset) =>
      asset.product.active &&
      asset.status === 'LIGADO' &&
      !isNonBillableThirdPartyHardware(asset.product) &&
      (asset.product.code === CRM_APP_SERVICE_CODE || isKitSharedServiceEligible(asset, items)),
  );
}
