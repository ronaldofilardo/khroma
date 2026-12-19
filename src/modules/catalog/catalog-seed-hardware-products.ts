import type { CatalogProductDefinition } from '@/modules/catalog/catalog-seed-definitions';
import {
  COMODATO_STANDARD_PERIODS,
  TOTEM_PLUS_SERVICES,
  createLinks,
} from '@/modules/catalog/catalog-seed-service-links';

/** Equipamentos hardware (KME-0201 a KME-0207): painel led, totems, câmera, roteador e chip. */
export const HARDWARE_PRODUCTS: readonly CatalogProductDefinition[] = [
  {
    code: 'KME-0201', name: 'Painel Led mt²', supplierName: 'SIERRA',
    isHardware: true, hasComodato: true, comodatoMonths: COMODATO_STANDARD_PERIODS, total: 1600.0,
    participations: [{ actor: 'FORNECEDOR', role: 'SIERRA', amount: 1440.0 }, { actor: 'GESTOR', role: 'GESTOR', amount: 160.0 }],
  },
  {
    code: 'KME-0202', name: 'Totem Piso 2,5 MT', supplierName: 'SIERRA',
    isHardware: true, hasComodato: true, comodatoMonths: COMODATO_STANDARD_PERIODS, total: 75.0,
    participations: [{ actor: 'FORNECEDOR', role: 'SIERRA', amount: 67.5 }, { actor: 'GESTOR', role: 'GESTOR', amount: 7.5 }],
    serviceLinks: createLinks(['KMS-0104'], TOTEM_PLUS_SERVICES),
  },
  {
    code: 'KME-0203', name: 'Totem Parede 1,6 MT', supplierName: 'SIERRA',
    isHardware: true, hasComodato: true, comodatoMonths: COMODATO_STANDARD_PERIODS, total: 43.0,
    participations: [{ actor: 'FORNECEDOR', role: 'SIERRA', amount: 38.7 }, { actor: 'GESTOR', role: 'GESTOR', amount: 4.3 }],
    serviceLinks: createLinks(['KMS-0104'], TOTEM_PLUS_SERVICES),
  },
  {
    code: 'KME-0204', name: 'Totem Com Led 0,28X1,20 MT', supplierName: 'SIERRA',
    isHardware: true, hasComodato: true, comodatoMonths: COMODATO_STANDARD_PERIODS, total: 850.0,
    participations: [{ actor: 'FORNECEDOR', role: 'SIERRA', amount: 765.0 }, { actor: 'GESTOR', role: 'GESTOR', amount: 85.0 }],
    serviceLinks: createLinks(['KMS-0104'], TOTEM_PLUS_SERVICES),
  },
  {
    code: 'KME-0205', name: 'Camera IP 2MP', supplierName: 'SIERRA',
    isHardware: true, hasComodato: true, comodatoMonths: COMODATO_STANDARD_PERIODS, total: 27.0,
    participations: [{ actor: 'FORNECEDOR', role: 'SIERRA', amount: 24.3 }, { actor: 'GESTOR', role: 'GESTOR', amount: 2.7 }],
    serviceLinks: createLinks(['KMS-0102', 'KMS-0104'], TOTEM_PLUS_SERVICES),
  },
  {
    code: 'KME-0206', name: 'Roteador 4G', supplierName: 'SIERRA',
    isHardware: true, hasComodato: true, comodatoMonths: COMODATO_STANDARD_PERIODS, total: 49.0,
    participations: [{ actor: 'FORNECEDOR', role: 'SIERRA', amount: 44.1 }, { actor: 'GESTOR', role: 'GESTOR', amount: 4.9 }],
    serviceLinks: createLinks(['KMS-0101', 'KMS-0102'], ['KMS-0104', ...TOTEM_PLUS_SERVICES.filter((code) => code !== 'KMS-0101')]),
  },
  {
    code: 'KME-0207', name: 'Chip 4G', supplierName: 'SIERRA',
    isHardware: true, hasComodato: true, comodatoMonths: COMODATO_STANDARD_PERIODS, total: 36.0,
    participations: [{ actor: 'FORNECEDOR', role: 'SIERRA', amount: 32.4 }, { actor: 'GESTOR', role: 'GESTOR', amount: 3.6 }],
    serviceLinks: createLinks(['KMS-0101', 'KMS-0102'], ['KMS-0104', ...TOTEM_PLUS_SERVICES.filter((code) => code !== 'KMS-0101')]),
  },
] as const;
