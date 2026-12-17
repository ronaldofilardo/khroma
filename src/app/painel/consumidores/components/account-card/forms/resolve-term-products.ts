import {
  resolvePriceForTerm,
  type ContractTermMonths,
} from '@/modules/catalog/domain/contract-term-rules';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';

/** Projeta todos os produtos e serviços associados para o prazo mensal escolhido (24/36/48). */
export function resolveProductsForContractTerm(
  products: readonly ProductOptionDto[],
  termMonths: ContractTermMonths,
): ProductOptionDto[] {
  return products.map((product) => ({
    ...product,
    currentPrice: resolvePriceForTerm(product.pricesByTerm, termMonths, product.currentPrice),
    baseServices: product.baseServices?.map((srv) => ({
      ...srv,
      currentPrice: resolvePriceForTerm(srv.pricesByTerm, termMonths, srv.currentPrice),
    })),
    associatedServices: product.associatedServices.map((srv) => ({
      ...srv,
      currentPrice: resolvePriceForTerm(srv.pricesByTerm, termMonths, srv.currentPrice),
    })),
  }));
}
