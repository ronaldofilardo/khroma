import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';
import { isThirdPartyHardwareAsset } from '@/modules/contracts/domain/third-party-hardware';

type EligibleLicenseItem = {
  readonly status: 'LIGADO' | 'DESLIGADO';
  readonly parentItemId?: string | null;
  readonly equipmentKitId?: string | null;
  readonly serialNumber?: string | null;
  readonly isThirdPartyHardware?: boolean;
  readonly product: {
    readonly code: string;
    readonly active: boolean;
    readonly isHardware?: boolean;
    readonly hasComodato?: boolean;
  } | null;
};

function isKitSharedServiceEligible(
  asset: EligibleLicenseItem,
  items: readonly EligibleLicenseItem[],
): boolean {
  if (!asset.equipmentKitId || asset.parentItemId || asset.product?.isHardware !== false) {
    return true;
  }
  return items.some(
    (other) =>
      other.equipmentKitId === asset.equipmentKitId &&
      (other.isThirdPartyHardware === true ||
        (other.product !== null &&
          other.product.active &&
          other.product.isHardware === true &&
          (other.status === 'LIGADO' || Boolean(other.serialNumber)))),
  );
}

export function filterEligibleLicenseItems<T extends EligibleLicenseItem>(
  items: readonly T[],
): (T & { readonly product: NonNullable<T['product']> })[] {
  const billableItems = items.filter(
    (asset): asset is T & { readonly product: NonNullable<T['product']> } =>
      asset.status === 'LIGADO' &&
      asset.product !== null &&
      asset.product.active &&
      asset.product.isHardware !== true &&
      !isThirdPartyHardwareAsset(asset),
  );

  const nonCrmEligible = billableItems.filter(
    (asset) => asset.product.code !== CRM_APP_SERVICE_CODE && isKitSharedServiceEligible(asset, items),
  );
  const hasActiveHardware = items.some(
    (asset) =>
      asset.product !== null &&
      asset.product.active &&
      asset.product.isHardware === true &&
      (asset.status === 'LIGADO' || asset.product.hasComodato === true),
  );
  if (nonCrmEligible.length === 0 && !hasActiveHardware) return [];

  return billableItems.filter(
    (asset) => asset.product.code === CRM_APP_SERVICE_CODE || isKitSharedServiceEligible(asset, items),
  );
}
