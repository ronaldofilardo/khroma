import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';
import { computeCrmLineDetail, computePriceNotice } from './catalog-form-notices';
import { computeServicesBreakdown } from './catalog-services-pricing';

type SerialOption = {
  readonly serialNumber: string;
  readonly batchCode?: string | null;
};

/** Estado de preço/estoque derivado da seleção no formulário de catálogo. */
export type CatalogPricingState = {
  readonly canActivateSelectedProduct: boolean;
  readonly productPrice: number;
  readonly servicesPrice: number;
  readonly requiredServicesCount: number;
  readonly optionalServicesCount: number;
  readonly hasNewEligibleUse: boolean;
  readonly crmLicensePrice: number | null;
  readonly crmLicenseAmount: number | null;
  readonly totalMonthlyEstimate: number | null;
  readonly dueAtActivation: number | null;
  readonly crmLineDetail: string;
  readonly priceNotice: string;
  readonly availableSerials: readonly SerialOption[];
  readonly hasHardwareStock: boolean;
};

function computeCrmLicenseAmount(
  hasEligibleUse: boolean,
  hasNewEligibleUse: boolean,
  crmLicensePrice: number | null,
): number | null {
  if (hasEligibleUse) return 0;
  return hasNewEligibleUse ? crmLicensePrice : 0;
}

/** Preço, licença CRM, estoque e avisos da estimativa da 1ª licença. */
export function computeCatalogPricing(input: {
  readonly products: readonly ProductOptionDto[];
  readonly selectedProduct: ProductOptionDto | undefined;
  readonly selectedServiceIds: string[];
  readonly hasEligibleUse: boolean;
}): CatalogPricingState {
  const { products, selectedProduct, selectedServiceIds, hasEligibleUse } = input;
  const isHardware = selectedProduct?.isHardware ?? false;
  const canActivateSelectedProduct =
    selectedProduct !== undefined && selectedProduct.currentPrice !== null;
  const productPrice = selectedProduct?.currentPrice ?? 0;
  const { servicesPrice, requiredServicesCount, optionalServicesCount } = computeServicesBreakdown(
    products,
    selectedProduct,
    selectedServiceIds,
    isHardware,
    canActivateSelectedProduct,
  );
  const hasNewEligibleUse = canActivateSelectedProduct;
  const crmLicensePrice =
    products.find((product) => product.code === CRM_APP_SERVICE_CODE)?.currentPrice ?? null;
  const crmLicenseAmount = computeCrmLicenseAmount(hasEligibleUse, hasNewEligibleUse, crmLicensePrice);
  const totalMonthlyEstimate =
    crmLicenseAmount === null ? null : Number((productPrice + servicesPrice + crmLicenseAmount).toFixed(2));
  const dueAtActivation = canActivateSelectedProduct ? totalMonthlyEstimate : 0;
  const crmLineDetail = computeCrmLineDetail(hasEligibleUse, hasNewEligibleUse, crmLicenseAmount);
  const priceNotice = computePriceNotice(selectedProduct !== undefined, canActivateSelectedProduct, totalMonthlyEstimate);
  const availableSerials = selectedProduct?.availableSerials ?? [];
  const hasHardwareStock = !isHardware || availableSerials.length > 0;

  return {
    canActivateSelectedProduct, productPrice, servicesPrice, requiredServicesCount, optionalServicesCount,
    hasNewEligibleUse, crmLicensePrice, crmLicenseAmount, totalMonthlyEstimate, dueAtActivation,
    crmLineDetail, priceNotice, availableSerials, hasHardwareStock,
  };
}
