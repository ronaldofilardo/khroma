import type { CatalogProductDefinition } from '@/modules/catalog/catalog-seed-definitions';
import {
  COMODATO_STANDARD_PERIODS,
  TOTEM_PLUS_SERVICES,
  createLinks,
} from '@/modules/catalog/catalog-seed-service-links';

/** Detecção adicional e mídia (KMS-0112, 0114, 0115 e 0116). */
export const DETECTION_PRODUCTS: readonly CatalogProductDefinition[] = [
  {
    code: 'KMS-0112',
    name: 'Detecção de Humano',
    supplierName: 'Khroma',
    isHardware: false,
    total: 31.9,
    participations: [
      { actor: 'SUPORTE', role: 'KHROMA', amount: 15.52 },
      { actor: 'SPE', role: 'XEQMATE', amount: 10.0 },
      { actor: 'GESTOR', role: 'GESTOR', amount: 3.19 },
    ],
  },
  {
    code: 'KMS-0114',
    name: 'Vgilância Perimetral / Cruzamento de Linha',
    supplierName: 'Khroma',
    isHardware: false,
    total: 31.9,
    participations: [
      { actor: 'SUPORTE', role: 'KHROMA', amount: 15.52 },
      { actor: 'SPE', role: 'XEQMATE', amount: 10.0 },
      { actor: 'GESTOR', role: 'GESTOR', amount: 3.19 },
    ],
  },
  {
    code: 'KMS-0115',
    name: 'Detecção de Garupa',
    supplierName: 'Khroma',
    isHardware: false,
    total: 31.9,
    participations: [
      { actor: 'SUPORTE', role: 'KHROMA', amount: 15.52 },
      { actor: 'SPE', role: 'XEQMATE', amount: 10.0 },
      { actor: 'GESTOR', role: 'GESTOR', amount: 3.19 },
    ],
  },
  {
    code: 'KMS-0116',
    name: 'Midia Outdoor - TOTEM',
    supplierName: 'MKT',
    isHardware: true,
    hasComodato: true,
    comodatoMonths: COMODATO_STANDARD_PERIODS,
    total: 300.0,
    participations: [
      { actor: 'SPE', role: 'MKT', amount: 270.0 },
      { actor: 'GESTOR', role: 'GESTOR', amount: 30.0 },
    ],
    serviceLinks: createLinks(['KMS-0104'], TOTEM_PLUS_SERVICES),
  },
] as const;
