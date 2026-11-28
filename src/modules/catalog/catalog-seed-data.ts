export interface CatalogCompanyDefinition {
  readonly name: string;
  readonly document: string;
}

export interface CatalogProductParticipationDefinition {
  readonly actor: 'SUPORTE' | 'SPE' | 'GESTOR';
  readonly role: 'KHROMA' | 'XEQMATE' | 'SIERRA' | 'MKT' | 'OMNI' | 'GESTOR';
  readonly amount: number;
}

export interface CatalogProductServiceLinkDefinition {
  readonly serviceCode: string;
  readonly kind: 'OBRIGATORIO' | 'OPCIONAL';
}

export interface CatalogProductDefinition {
  readonly code: string;
  readonly name: string;
  readonly supplierName: string;
  readonly isHardware: boolean;
  readonly hasComodato?: boolean;
  readonly comodatoMonths?: readonly number[];
  readonly total: number;
  readonly participations: readonly CatalogProductParticipationDefinition[];
  readonly serviceLinks?: readonly CatalogProductServiceLinkDefinition[];
}

export const CATALOG_COMPANIES: readonly CatalogCompanyDefinition[] = [
  { name: 'SIERRA', document: '11222333000181' },
  { name: 'Omni', document: '22333444000181' },
  { name: 'Khroma', document: '33444555000181' },
  { name: 'MKT', document: '44555666000181' },
] as const;

const COMODATO_STANDARD_PERIODS = [24, 36, 48] as const;

const TOTEM_PLUS_SERVICES: readonly string[] = [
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

const CONNECTIVITY_PLUS_SERVICES: readonly string[] = [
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

const ALL_CRM_SERVICES: readonly string[] = [
  ...CONNECTIVITY_PLUS_SERVICES,
  'KMS-0116',
] as const;

function createLinks(
  mandatory: readonly string[],
  optional: readonly string[],
): readonly CatalogProductServiceLinkDefinition[] {
  return [
    ...mandatory.map((serviceCode) => ({ serviceCode, kind: 'OBRIGATORIO' as const })),
    ...optional.map((serviceCode) => ({ serviceCode, kind: 'OPCIONAL' as const })),
  ];
}

export const CATALOG_PRODUCTS: readonly CatalogProductDefinition[] = [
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
  {
    code: 'KMC-0101',
    name: 'CRM ( Financeiro, Kit MTK, Suporte, Treinamento)',
    supplierName: 'Omni',
    isHardware: false,
    hasComodato: true,
    comodatoMonths: COMODATO_STANDARD_PERIODS,
    total: 29.0,
    participations: [
      { actor: 'SPE', role: 'OMNI', amount: 26.1 },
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
      { actor: 'SPE', role: 'XEQMATE', amount: 10.0 },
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
      { actor: 'SPE', role: 'XEQMATE', amount: 125.0 },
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
      { actor: 'SPE', role: 'XEQMATE', amount: 18.0 },
      { actor: 'GESTOR', role: 'GESTOR', amount: 3.9 },
    ],
  },
  {
    code: 'KMS-0105',
    name: 'Botão S.O.S.',
    supplierName: 'Khroma',
    isHardware: false,
    total: 9.9,
    participations: [
      { actor: 'SUPORTE', role: 'KHROMA', amount: 7.92 },
      { actor: 'GESTOR', role: 'GESTOR', amount: 0.99 },
    ],
  },
  {
    code: 'KMS-0106',
    name: 'LPR (Detacção de Placa de Veículo)',
    supplierName: 'Khroma',
    isHardware: false,
    total: 159.0,
    participations: [
      { actor: 'SUPORTE', role: 'KHROMA', amount: 52.2 },
      { actor: 'SPE', role: 'XEQMATE', amount: 75.0 },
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
      { actor: 'SPE', role: 'XEQMATE', amount: 55.0 },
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
      { actor: 'SPE', role: 'XEQMATE', amount: 140.0 },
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
      { actor: 'SPE', role: 'XEQMATE', amount: 120.0 },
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
      { actor: 'SPE', role: 'XEQMATE', amount: 10.0 },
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
      { actor: 'SPE', role: 'XEQMATE', amount: 10.0 },
      { actor: 'GESTOR', role: 'GESTOR', amount: 3.19 },
    ],
  },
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
    isHardware: false,
    total: 300.0,
    participations: [
      { actor: 'SPE', role: 'MKT', amount: 270.0 },
      { actor: 'GESTOR', role: 'GESTOR', amount: 30.0 },
    ],
  },
] as const;
