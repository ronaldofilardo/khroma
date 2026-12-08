import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';

type EligibleLicenseItem = {
  readonly status: 'LIGADO' | 'DESLIGADO';
  readonly parentItemId?: string | null;
  readonly equipmentComboId?: string | null;
  readonly product: {
    readonly code: string;
    readonly active: boolean;
    readonly isHardware?: boolean;
  };
};

function isComboSharedServiceEligible(
  asset: EligibleLicenseItem,
  items: readonly EligibleLicenseItem[],
): boolean {
  if (!asset.equipmentComboId || asset.parentItemId || asset.product.isHardware !== false) {
    return true;
  }
  return items.some(
    (other) =>
      other.equipmentComboId === asset.equipmentComboId &&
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
      asset.product.code !== CRM_APP_SERVICE_CODE &&
      isComboSharedServiceEligible(asset, items),
  );
  if (nonCrmEligible.length === 0) return [];

  return items.filter(
    (asset) =>
      asset.product.active &&
      asset.status === 'LIGADO' &&
      (asset.product.code === CRM_APP_SERVICE_CODE || isComboSharedServiceEligible(asset, items)),
  );
}
