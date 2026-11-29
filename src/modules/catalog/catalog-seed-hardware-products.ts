import type { CatalogProductDefinition } from '@/modules/catalog/catalog-seed-definitions';
import {
  COMODATO_STANDARD_PERIODS,
  CONNECTIVITY_PLUS_SERVICES,
  TOTEM_PLUS_SERVICES,
  createLinks,
} from '@/modules/catalog/catalog-seed-service-links';

/** Equipamentos hardware (KME-0202 a KME-0207): totems, câmera, roteador e chip. */
export const HARDWARE_PRODUCTS: readonly CatalogProductDefinition[] = [
  {
    code: 'KME-0202',
    name: 'Totem Piso 2,5 MT',
    supplierName: 'SIERRA',
    isHardware: true,
    hasComodato: true,
    comodatoMonths: COMODATO_STANDARD_PERIODS,
    total: 75.0,
    participations: [
      { actor: 'SPE', role: 'SIERRA', amount: 67.5 },
      { actor: 'GESTOR', role: 'GESTOR', amount: 7.5 },
    ],
    serviceLinks: createLinks(['KMS-0104'], TOTEM_PLUS_SERVICES),
  },
  {
    code: 'KME-0203',
    name: 'Totem Parede 1,6 MT',
    supplierName: 'SIERRA',
    isHardware: true,
    hasComodato: true,
    comodatoMonths: COMODATO_STANDARD_PERIODS,
    total: 43.0,
    participations: [
      { actor: 'SPE', role: 'SIERRA', amount: 38.7 },
      { actor: 'GESTOR', role: 'GESTOR', amount: 4.3 },
    ],
    serviceLinks: createLinks(['KMS-0104'], TOTEM_PLUS_SERVICES),
  },
  {
    code: 'KME-0204',
    name: 'Totem Com Led 0,28X1,20 MT',
    supplierName: 'SIERRA',
    isHardware: true,
    hasComodato: true,
    comodatoMonths: COMODATO_STANDARD_PERIODS,
    total: 850.0,
    participations: [
      { actor: 'SPE', role: 'SIERRA', amount: 765.0 },
      { actor: 'GESTOR', role: 'GESTOR', amount: 85.0 },
    ],
    serviceLinks: createLinks(['KMS-0104'], TOTEM_PLUS_SERVICES),
  },
  {
    code: 'KME-0205',
    name: 'Camera IP 2MP',
    supplierName: 'SIERRA',
    isHardware: true,
    hasComodato: true,
    comodatoMonths: COMODATO_STANDARD_PERIODS,
    total: 27.0,
    participations: [
      { actor: 'SPE', role: 'SIERRA', amount: 24.3 },
      { actor: 'GESTOR', role: 'GESTOR', amount: 2.7 },
    ],
    serviceLinks: createLinks(['KMS-0102', 'KMS-0104'], TOTEM_PLUS_SERVICES),
  },
  {
    code: 'KME-0206',
    name: 'Roteador 4G',
    supplierName: 'SIERRA',
    isHardware: true,
    hasComodato: true,
    comodatoMonths: COMODATO_STANDARD_PERIODS,
    total: 49.0,
    participations: [
      { actor: 'SPE', role: 'SIERRA', amount: 44.1 },
      { actor: 'GESTOR', role: 'GESTOR', amount: 4.9 },
    ],
    serviceLinks: createLinks([], CONNECTIVITY_PLUS_SERVICES),
  },
  {
    code: 'KME-0207',
    name: 'Chip 4G',
    supplierName: 'SIERRA',
    isHardware: true,
    hasComodato: true,
    comodatoMonths: COMODATO_STANDARD_PERIODS,
    total: 20.0,
    participations: [
      { actor: 'SPE', role: 'SIERRA', amount: 18.0 },
      { actor: 'GESTOR', role: 'GESTOR', amount: 2.0 },
    ],
    serviceLinks: createLinks([], CONNECTIVITY_PLUS_SERVICES),
  },
] as const;
