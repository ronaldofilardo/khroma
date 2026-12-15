import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';
import { computeCrmLineDetail, computePriceNotice } from './catalog-form-notices';

type SerialOption = {
  readonly serialNumber: string;
  readonly batchCode?: string | null;
};

/** Estado de preço/estoque derivado da seleção no formulário de catálogo. */
export type CatalogPricingState = {
  readonly canActivateSelectedProduct: boolean;
  readonly productPrice: number;
  readonly servicesPrice: number;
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

/** Serviços adicionais escolhidos, contados uma única vez na estimativa. */
function computeServicesPrice(
  products: readonly ProductOptionDto[],
  selectedServiceIds: string[],
  isHardware: boolean,
  canActivate: boolean,
): number {
  if (!isHardware || !canActivate) return 0;
  const rawServices = [...new Set(selectedServiceIds)].reduce((sum, serviceId) => {
    const service = products.find((product) => product.id === serviceId);
    return service && service.code !== CRM_APP_SERVICE_CODE && !service.isHardware
      ? sum + (service.currentPrice ?? 0)
      : sum;
  }, 0);
  return Number(rawServices.toFixed(2));
}

function computeCrmLicenseAmount(
  hasEligibleUse: boolean,
  hasNewEligibleUse: boolean,
  crmLicensePrice: number | null,
): number | null {
  if (hasEligibleUse) return 0;
  if (!hasNewEligibleUse) return 0;
  return crmLicensePrice;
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
  const servicesPrice = computeServicesPrice(
    products,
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
  const priceNotice = computePriceNotice(
    selectedProduct !== undefined,
    canActivateSelectedProduct,
    totalMonthlyEstimate,
  );
  const availableSerials = selectedProduct?.availableSerials ?? [];
  const hasHardwareStock = !isHardware || availableSerials.length > 0;

  return {
    canActivateSelectedProduct,
    productPrice,
    servicesPrice,
    hasNewEligibleUse,
    crmLicensePrice,
    crmLicenseAmount,
    totalMonthlyEstimate,
    dueAtActivation,
    crmLineDetail,
    priceNotice,
    availableSerials,
    hasHardwareStock,
  };
}
