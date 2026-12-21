import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-vigency-rules';
import type { TermPricesMap } from '@/modules/catalog/domain/contract-term-rules';
import type {
  AssociatedServiceOptionDto,
  ProductOptionDto,
} from '@/app/painel/consumidores/dto';
import type { RawAvailableStock, RawPrice, RawProduct } from '@/app/painel/consumidores/raw-panel-types';

function toTermPrices(prices: readonly RawPrice[] | undefined, now: Date): TermPricesMap {
  const p24 = prices ? findCurrentLicensePrice(prices, now, 24) : null;
  const p36 = prices ? findCurrentLicensePrice(prices, now, 36) : null;
  const p48 = prices ? findCurrentLicensePrice(prices, now, 48) : null;
  return {
    24: p24 === null ? null : Number(String(p24.amount)),
    36: p36 === null ? null : Number(String(p36.amount)),
    48: p48 === null ? null : Number(String(p48.amount)),
  };
}

/** Converte os produtos brutos em `ProductOptionDto` com preços por prazo e seriais em estoque. */
export function toProductDtos(
  products: readonly RawProduct[],
  now: Date,
  availableStock: readonly RawAvailableStock[],
): ProductOptionDto[] {
  return products.map((product) => {
    const pricesByTerm = toTermPrices(product.licensePrices, now);
    const serviceLinks = (product.hardwareServiceLinks ?? [])
      .filter((link) => link.service.active)
      .map((link) => {
        const srvPrices = toTermPrices(link.service.licensePrices, now);
        return {
          kind: link.kind,
          service: {
            id: link.service.id,
            code: link.service.code,
            name: link.service.name,
            currentPrice: srvPrices[24],
            pricesByTerm: srvPrices,
          },
        };
      });
    const baseServices: AssociatedServiceOptionDto[] = serviceLinks
      .filter((link) => link.kind === 'OBRIGATORIO')
      .map((link) => link.service);
    const associatedServices: AssociatedServiceOptionDto[] = serviceLinks
      .filter((link) => link.kind !== 'OBRIGATORIO')
      .map((link) => link.service);

    const availableSerials = availableStock
      .filter((inv) => inv.product.id === product.id)
      .map((inv) => {
        const compSerials = (inv.bundleComponents ?? []).map((comp) => comp.serialNumber);
        return {
          serialNumber: inv.serialNumber,
          batchCode: inv.batch?.code ?? null,
          ...(compSerials.length > 0 ? { bundleComponentSerials: compSerials } : {}),
        };
      });

    return {
      id: product.id,
      code: product.code,
      name: product.name,
      isHardware: Boolean(product.isHardware),
      hasComodato: Boolean(product.hasComodato),
      currentPrice: pricesByTerm[24],
      pricesByTerm,
      baseServices,
      associatedServices,
      availableSerials,
    };
  });
}
