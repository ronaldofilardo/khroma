/**
 * Definições de produto compartilhadas pelo seed do catálogo (Sprint B, §6.1).
 * Os arrays de dados importam estes tipos; a composição final fica em `catalog-seed-data.ts`.
 */

export interface CatalogProductParticipationDefinition {
  readonly actor: 'SUPORTE' | 'FORNECEDOR' | 'GESTOR';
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
  readonly hardwareCategory?: 'CAMERA' | 'CONECTIVIDADE' | 'TOTEM' | 'PAINEL' | 'OUTRO';
  readonly hasComodato?: boolean;
  readonly comodatoMonths?: readonly number[];
  readonly total: number;
  readonly participations: readonly CatalogProductParticipationDefinition[];
  readonly serviceLinks?: readonly CatalogProductServiceLinkDefinition[];
}
