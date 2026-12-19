import type { CatalogProductDefinition } from '@/modules/catalog/catalog-seed-definitions';
import {
  ALL_CRM_SERVICES,
  COMODATO_STANDARD_PERIODS,
  createLinks,
} from '@/modules/catalog/catalog-seed-service-links';

/** CRM e serviços essenciais Khroma (KMC-0101, KMS-0101, 0102, 0104 e 0105). */
export const SERVICE_PRODUCTS: readonly CatalogProductDefinition[] = [
  {
    code: 'KMC-0101',
    name: 'CRM ( Financeiro, Kit MTK, Suporte, Treinamento)',
    supplierName: 'Omni',
    isHardware: false,
    hasComodato: true,
    comodatoMonths: COMODATO_STANDARD_PERIODS,
    total: 29.0,
    participations: [
      { actor: 'FORNECEDOR', role: 'OMNI', amount: 26.1 },
      { actor: 'GESTOR', role: 'GESTOR', amount: 2.9 },
    ],
    serviceLinks: createLinks(ALL_CRM_SERVICES, []),
  },
  {
    code: 'KMS-0101',
    name: 'Personalização de APP',
    supplierName: 'Khroma',
    isHardware: false,
    total: 39.0,
    participations: [
      { actor: 'SUPORTE', role: 'KHROMA', amount: 21.2 },
      { actor: 'FORNECEDOR', role: 'XEQMATE', amount: 10.0 },
      { actor: 'GESTOR', role: 'GESTOR', amount: 3.9 },
    ],
  },
  {
    code: 'KMS-0102',
    name: 'Portaria Inteligente (video chamada + SIP + controle de acesso)',
    supplierName: 'Khroma',
    isHardware: false,
    total: 239.0,
    participations: [
      { actor: 'SUPORTE', role: 'KHROMA', amount: 66.2 },
      { actor: 'FORNECEDOR', role: 'XEQMATE', amount: 125.0 },
      { actor: 'GESTOR', role: 'GESTOR', amount: 23.9 },
    ],
  },
  {
    code: 'KMS-0104',
    name: 'Vigilância Colaborativa + 7 Dias + Botão S.O.S.',
    supplierName: 'Khroma',
    isHardware: false,
    total: 39.0,
    participations: [
      { actor: 'SUPORTE', role: 'KHROMA', amount: 13.2 },
      { actor: 'FORNECEDOR', role: 'XEQMATE', amount: 18.0 },
      { actor: 'GESTOR', role: 'GESTOR', amount: 3.9 },
    ],
  },
  {
    code: 'KMS-0105',
    name: 'Botão S.O.S.',
    supplierName: 'Khroma',
    isHardware: false,
    total: 8.9,
    participations: [
      { actor: 'SUPORTE', role: 'KHROMA', amount: 8.01 },
      { actor: 'GESTOR', role: 'GESTOR', amount: 0.89 },
    ],
  },
] as const;
