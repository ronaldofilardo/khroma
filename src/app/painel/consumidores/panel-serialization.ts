import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-vigency-rules';
import type {
  AssociatedServiceOptionDto,
  AccountDto,
  PanelDto,
  ProductOptionDto,
} from '@/app/painel/consumidores/dto';
import type {
  RawAvailableStock,
  RawPanel,
} from '@/app/painel/consumidores/raw-panel-types';
import { toAccountDto } from './account-serialization';

/**
 * Serialização do painel bruto → `PanelDto` (Sprints C e D).
 * Contas, opções de produto com preço vigente e estoque disponível.
 */
export function toPanelDto(
  raw: RawPanel,
  now: Date,
  availableStock: readonly RawAvailableStock[] = [],
): PanelDto {
  const accounts: AccountDto[] = raw.accounts.map((account) => toAccountDto(account, now));

  const products: ProductOptionDto[] = raw.products.map((product) => {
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

  return { accounts, products };
}
