import type { CatalogProductDefinition } from '@/modules/catalog/catalog-seed-definitions';

/** Serviços de visão computacional (KMS-0106 a KMS-0111): LPR, biometria, mapa de calor e contagem. */
export const VISION_PRODUCTS: readonly CatalogProductDefinition[] = [
  {
    code: 'KMS-0106',
    name: 'LPR (Detacção de Placa de Veículo)',
    supplierName: 'Khroma',
    isHardware: false,
    total: 159.0,
    participations: [
      { actor: 'SUPORTE', role: 'KHROMA', amount: 52.2 },
      { actor: 'FORNECEDOR', role: 'XEQMATE', amount: 75.0 },
      { actor: 'GESTOR', role: 'GESTOR', amount: 15.9 },
    ],
  },
  {
    code: 'KMS-0107',
    name: 'Biometria Facial (Detecção de Face)',
    supplierName: 'Khroma',
    isHardware: false,
    total: 139.0,
    participations: [
      { actor: 'SUPORTE', role: 'KHROMA', amount: 56.2 },
      { actor: 'FORNECEDOR', role: 'XEQMATE', amount: 55.0 },
      { actor: 'GESTOR', role: 'GESTOR', amount: 13.9 },
    ],
  },
  {
    code: 'KMS-0108',
    name: 'LPR com 30 dias de detenção',
    supplierName: 'Khroma',
    isHardware: false,
    total: 269.0,
    participations: [
      { actor: 'SUPORTE', role: 'KHROMA', amount: 75.2 },
      { actor: 'FORNECEDOR', role: 'XEQMATE', amount: 140.0 },
      { actor: 'GESTOR', role: 'GESTOR', amount: 26.9 },
    ],
  },
  {
    code: 'KMS-0109',
    name: 'Biometria Facial com 30 dias detenção',
    supplierName: 'Khroma',
    isHardware: false,
    total: 239.0,
    participations: [
      { actor: 'SUPORTE', role: 'KHROMA', amount: 71.2 },
      { actor: 'FORNECEDOR', role: 'XEQMATE', amount: 120.0 },
      { actor: 'GESTOR', role: 'GESTOR', amount: 23.9 },
    ],
  },
  {
    code: 'KMS-0110',
    name: 'Mapa de Calor / Aglomeração',
    supplierName: 'Khroma',
    isHardware: false,
    total: 31.9,
    participations: [
      { actor: 'SUPORTE', role: 'KHROMA', amount: 15.52 },
      { actor: 'FORNECEDOR', role: 'XEQMATE', amount: 10.0 },
      { actor: 'GESTOR', role: 'GESTOR', amount: 3.19 },
    ],
  },
  {
    code: 'KMS-0111',
    name: 'Detecção / Contator de Objetos',
    supplierName: 'Khroma',
    isHardware: false,
    total: 31.9,
    participations: [
      { actor: 'SUPORTE', role: 'KHROMA', amount: 15.52 },
      { actor: 'FORNECEDOR', role: 'XEQMATE', amount: 10.0 },
      { actor: 'GESTOR', role: 'GESTOR', amount: 3.19 },
    ],
  },
] as const;
