'use client';

import { useMemo } from 'react';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import { validateCatalogSelection, calculatePriceBreakdown } from '@/app/painel/consumidores/utils';

interface UseValidationOptions {
  readonly selectedProductId: string;
  readonly serialNumberInput: string;
  readonly selectedServiceIds: readonly string[];
  readonly products: readonly ProductOptionDto[];
}

export function useValidation({
  selectedProductId,
  serialNumberInput,
  selectedServiceIds,
  products,
}: UseValidationOptions) {
  const selectedProduct = useMemo(
    () => products.find((product) => product.id === selectedProductId),
    [products, selectedProductId],
  );

  const validation = useMemo(
    () =>
      validateCatalogSelection({
        selectedProduct,
        serialNumberInput,
      }),
    [selectedProduct, serialNumberInput],
  );

  const priceBreakdown = useMemo(
    () => calculatePriceBreakdown(selectedProduct, selectedServiceIds, products),
    [selectedProduct, selectedServiceIds, products],
  );

  return {
    selectedProduct,
    validation,
    priceBreakdown,
    isHardware: selectedProduct?.isHardware ?? false,
    associatedServices: selectedProduct?.associatedServices ?? [],
    generalServices: products.filter((product) => !product.isHardware),
  };
}