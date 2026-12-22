/**
 * DTOs serializáveis das configurações (Sprint B).
 * O servidor converte Decimal e Date em primitivos antes de passar aos
 * componentes de cliente; documento exibido sempre mascarado (SB-17).
 * Tipos brutos do banco em `raw-catalog-types.ts`; serialização em
 * `catalog-serialization.ts` e `catalog-dto-mappers.ts`.
 */

import type { TermPricesMap } from '@/modules/catalog/domain/contract-term-rules';
import type { ComodatoVersionDto } from './comodato-version-dto';

export type { ComodatoVersionDto };

export type InventorySerialDto = {
  readonly id: string;
  readonly serialNumber: string;
  readonly status: string;
  readonly assignedOrgId?: string | null;
  readonly assignedOrgName?: string;
  readonly consumerAccountName?: string | null;
};

export type ProductServiceLinkDto = {
  readonly serviceId: string;
  readonly serviceCode: string;
  readonly serviceName: string;
  readonly kind: 'OBRIGATORIO' | 'OPCIONAL';
  readonly currentPrice?: number | null;
};

export type ProductDto = {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly description: string | null;
  readonly isHardware: boolean;
  readonly hardwareCategory?: 'CAMERA' | 'CONECTIVIDADE' | 'TOTEM' | 'PAINEL' | 'OUTRO' | null;
  readonly hasComodato: boolean;
  readonly comodatoMonths: number | null;
  readonly equipmentPrice?: number | null;
  readonly active: boolean;
  readonly hasCurrentPrice: boolean;
  readonly pricesByTerm?: TermPricesMap;
  readonly baseServiceIds?: readonly string[];
  readonly associatedServiceIds?: readonly string[];
  readonly serviceLinks?: readonly ProductServiceLinkDto[];
  readonly inventorySerials?: readonly InventorySerialDto[];
};

export type CompanyDto = {
  readonly id: string;
  readonly name: string;
  readonly documentMasked: string | null;
  readonly active: boolean;
};

export type LinkDto = {
  readonly id: string;
  readonly productId: string;
  readonly companyId: string;
  readonly productCode: string;
  readonly productLabel: string;
  readonly companyName: string;
  readonly repassAmount: number;
  readonly validFrom: string;
  readonly validTo: string | null;
  readonly vigent: boolean;
};

export type PriceDto = {
  readonly id: string;
  readonly productId: string;
  readonly productLabel: string;
  readonly termMonths?: number;
  readonly amount: number;
  readonly validFrom: string;
  readonly validTo: string | null;
  readonly vigent: boolean;
};

export type ParticipationDto = {
  readonly id: string;
  readonly productId: string;
  readonly productLabel: string;
  readonly actor: string;
  readonly role: string;
  readonly sharePercent: number;
  readonly shareAmount: number;
  readonly status: string;
  readonly validFrom: string;
  readonly validTo: string | null;
  readonly usable: boolean;
};

export type PolicyDto = {
  readonly id: string;
  readonly version: number;
  readonly blockAfterDays: number;
  readonly toleranceDays: number;
  readonly validFrom: string;
  readonly validTo: string | null;
  readonly vigent: boolean;
};

export type IntegratorOptionDto = {
  readonly id: string;
  readonly name: string;
};

export type CatalogDto = {
  readonly products: readonly ProductDto[];
  readonly companies: readonly CompanyDto[];
  readonly links: readonly LinkDto[];
  readonly prices: readonly PriceDto[];
  readonly participations: readonly ParticipationDto[];
  readonly policies: readonly PolicyDto[];
  readonly integrators: readonly IntegratorOptionDto[];
  readonly comodatoVersions?: readonly ComodatoVersionDto[];
  readonly currentComodatoVersion?: ComodatoVersionDto | null;
};
