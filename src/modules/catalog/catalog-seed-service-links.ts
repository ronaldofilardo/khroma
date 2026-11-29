import type { CatalogProductServiceLinkDefinition } from '@/modules/catalog/catalog-seed-definitions';

/** Períodos de comodato e listas de serviços compartilhados pelos produtos do seed. */

export const COMODATO_STANDARD_PERIODS = [24, 36, 48] as const;

export const TOTEM_PLUS_SERVICES: readonly string[] = [
  'KMS-0101',
  'KMS-0105',
  'KMS-0106',
  'KMS-0107',
  'KMS-0108',
  'KMS-0109',
  'KMS-0110',
  'KMS-0111',
  'KMS-0112',
  'KMS-0114',
  'KMS-0115',
] as const;

export const CONNECTIVITY_PLUS_SERVICES: readonly string[] = [
  'KMS-0101',
  'KMS-0102',
  'KMS-0104',
  'KMS-0105',
  'KMS-0106',
  'KMS-0107',
  'KMS-0108',
  'KMS-0109',
  'KMS-0110',
  'KMS-0111',
  'KMS-0112',
  'KMS-0114',
  'KMS-0115',
] as const;

export const ALL_CRM_SERVICES: readonly string[] = [
  ...CONNECTIVITY_PLUS_SERVICES,
  'KMS-0116',
] as const;

export function createLinks(
  mandatory: readonly string[],
  optional: readonly string[],
): readonly CatalogProductServiceLinkDefinition[] {
  return [
    ...mandatory.map((serviceCode) => ({ serviceCode, kind: 'OBRIGATORIO' as const })),
    ...optional.map((serviceCode) => ({ serviceCode, kind: 'OPCIONAL' as const })),
  ];
}
