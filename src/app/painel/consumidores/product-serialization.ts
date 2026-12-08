import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-vigency-rules';
import type {
  AssociatedServiceOptionDto,
  ProductOptionDto,
} from '@/app/painel/consumidores/dto';
import type { RawAvailableStock, RawProduct } from '@/app/painel/consumidores/raw-panel-types';

/** Converte os produtos brutos em `ProductOptionDto` com preço vigente e seriais em estoque. */
export function toProductDtos(
  products: readonly RawProduct[],
  now: Date,
  availableStock: readonly RawAvailableStock[],
): ProductOptionDto[] {
  return products.map((product) => {
    const price = product.licensePrices ? findCurrentLicensePrice(product.licensePrices, now) : null;
    const associatedServices: AssociatedServiceOptionDto[] = (product.hardwareServiceLinks ?? [])
      .filter((link) => link.kind !== 'OBRIGATORIO' && link.service.active)
      .map((link) => {
        const srvPrice = link.service.licensePrices
          ? findCurrentLicensePrice(link.service.licensePrices, now)
          : null;
        return {
          id: link.service.id,
          code: link.service.code,
          name: link.service.name,
          currentPrice: srvPrice === null ? null : Number(String(srvPrice.amount)),
        };
      });

    const availableSerials = availableStock
      .filter((inv) => inv.product.id === product.id)
      .map((inv) => ({ serialNumber: inv.serialNumber, batchCode: inv.batch?.code ?? null }));

    return {
      id: product.id,
      code: product.code,
      name: product.name,
      isHardware: Boolean(product.isHardware),
      hasComodato: Boolean(product.hasComodato),
      currentPrice: price === null ? null : Number(String(price.amount)),
      associatedServices,
      availableSerials,
    };
  });
}
