import type { ProductDto } from '@/app/painel/configuracoes/dto';

export type ProductFilterCriteria = {
  readonly codeQuery: string;
  readonly nameQuery: string;
};

export function filterProducts(
  products: readonly ProductDto[],
  filters: ProductFilterCriteria,
): readonly ProductDto[] {
  const codeNormalized = filters.codeQuery.trim().toLowerCase();
  const nameNormalized = filters.nameQuery.trim().toLowerCase();

  if (!codeNormalized && !nameNormalized) {
    return products;
  }

  return products.filter((product) => {
    if (codeNormalized && !product.code.toLowerCase().includes(codeNormalized)) {
      return false;
    }
    if (nameNormalized) {
      const nameMatch = product.name.toLowerCase().includes(nameNormalized);
      const descMatch = product.description?.toLowerCase().includes(nameNormalized) ?? false;
      if (!nameMatch && !descMatch) {
        return false;
      }
    }
    return true;
  });
}
