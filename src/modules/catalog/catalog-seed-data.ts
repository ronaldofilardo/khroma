import type { CatalogProductDefinition } from '@/modules/catalog/catalog-seed-definitions';
import { DETECTION_PRODUCTS } from '@/modules/catalog/catalog-seed-detection-products';
import { HARDWARE_PRODUCTS } from '@/modules/catalog/catalog-seed-hardware-products';
import { SERVICE_PRODUCTS } from '@/modules/catalog/catalog-seed-service-products';
import { VISION_PRODUCTS } from '@/modules/catalog/catalog-seed-vision-products';

/**
 * Seed do catálogo (Sprint B, §6.1): empresas e produtos.
 * Os produtos ficam agrupados por família em módulos próprios;
 * este módulo compõe a lista final usada pelo seed.
 */

interface CatalogCompanyDefinition {
  readonly name: string;
  readonly document: string;
}

export const CATALOG_COMPANIES: readonly CatalogCompanyDefinition[] = [
  { name: 'SIERRA', document: '11222333000181' },
  { name: 'Omni', document: '22333444000181' },
  { name: 'Khroma', document: '33444555000181' },
  { name: 'MKT', document: '44555666000181' },
] as const;

export const CATALOG_PRODUCTS: readonly CatalogProductDefinition[] = [
  ...HARDWARE_PRODUCTS,
  ...SERVICE_PRODUCTS,
  ...VISION_PRODUCTS,
  ...DETECTION_PRODUCTS,
] as const;
