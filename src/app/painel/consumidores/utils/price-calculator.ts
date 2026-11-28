import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { PriceBreakdown } from '@/app/painel/consumidores/types/account-card';

export function calculateAssetPriceBreakdown(
  asset: { readonly currentPrice: number | null; readonly isHardware: boolean },
  childServices: readonly { readonly currentPrice: number | null }[],
): PriceBreakdown {
  const hardwarePrice = asset.isHardware ? (asset.currentPrice ?? 0) : 0;
  const servicesPrice = childServices.reduce((sum, service) => sum + (service.currentPrice ?? 0), 0);

  return {
    hardwarePrice,
    servicesPrice,
    totalMonthlyEstimate: hardwarePrice + servicesPrice,
  };
}

export function calculateTotalMonthlyEstimate(
  selectedProduct: ProductOptionDto | undefined,
  selectedServiceIds: readonly string[],
  products: readonly ProductOptionDto[],
): number {
  const hardwarePrice = selectedProduct?.currentPrice ?? 0;

  const servicesPrice = selectedServiceIds.reduce((sum, serviceId) => {
    const foundProduct = products.find((product) => product.id === serviceId);
    return sum + (foundProduct?.currentPrice ?? 0);
  }, 0);

  return hardwarePrice + servicesPrice;
}