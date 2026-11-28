import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';

type EligibleLicenseItem = {
  readonly status: 'LIGADO' | 'DESLIGADO';
  readonly product: {
    readonly code: string;
    readonly active: boolean;
  };
};

export function filterEligibleLicenseItems<T extends EligibleLicenseItem>(
  items: readonly T[],
): T[] {
  const hasEligibleUsage = items.some(
    (asset) =>
      asset.status === 'LIGADO' &&
      asset.product.active &&
      asset.product.code !== CRM_APP_SERVICE_CODE,
  );
  if (!hasEligibleUsage) return [];

  return items.filter(
    (asset) =>
      asset.product.active &&
      asset.status === 'LIGADO' &&
      (asset.product.code !== CRM_APP_SERVICE_CODE || hasEligibleUsage),
  );
}
