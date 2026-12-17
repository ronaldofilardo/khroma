/**
 * Tipos brutos retornados pelo Prisma para o catálogo (Sprint B).
 * O servidor os converte nos DTOs públicos de `dto.ts` antes do render.
 */

export type DecimalLike = { toString(): string };

export type RawVigency = {
  readonly validFrom: Date;
  readonly validTo: Date | null;
  readonly termMonths?: number | null;
};

export type RawCatalog = {
  readonly products: readonly {
    readonly id: string;
    readonly code: string;
    readonly name: string;
    readonly description: string | null;
    readonly isHardware: boolean;
    readonly hasComodato: boolean;
    readonly comodatoMonths: number | null;
    readonly equipmentPrice?: DecimalLike | null;
    readonly active: boolean;
    readonly licensePrices: readonly (RawVigency & { readonly amount?: DecimalLike })[];
    readonly hardwareServiceLinks?: readonly {
      readonly serviceId: string;
      readonly kind?: string;
      readonly service?: {
        readonly id: string;
        readonly code: string;
        readonly name: string;
        readonly licensePrices?: readonly (RawVigency & { readonly amount: DecimalLike })[];
      };
    }[];
    readonly equipmentInventories?: readonly {
      readonly id: string;
      readonly serialNumber: string;
      readonly status: string;
      readonly assignedOrgId?: string | null;
      readonly assignedOrg?: { readonly id: string; readonly name: string } | null;
      readonly currentConsumerAccount?: { readonly id: string; readonly name: string } | null;
    }[];
  }[];
  readonly companies: readonly {
    readonly id: string;
    readonly name: string;
    readonly documentEncrypted: string | null;
    readonly active: boolean;
  }[];
  readonly links: readonly (RawVigency & {
    readonly id: string;
    readonly productId: string;
    readonly companyId: string;
    readonly repassAmount?: DecimalLike | null;
    readonly product: { readonly code: string; readonly name: string };
    readonly company: { readonly name: string };
  })[];
  readonly prices: readonly (RawVigency & {
    readonly id: string;
    readonly productId: string;
    readonly termMonths?: number | null;
    readonly amount: DecimalLike;
    readonly product: { readonly code: string; readonly name: string };
  })[];
  readonly participations: readonly (RawVigency & {
    readonly id: string;
    readonly productId: string;
    readonly actor: string;
    readonly role: string;
    readonly sharePercent: DecimalLike;
    readonly shareAmount?: DecimalLike | null;
    readonly status: string;
    readonly product: { readonly code: string; readonly name: string };
  })[];
  readonly policies: readonly (RawVigency & {
    readonly id: string;
    readonly version: number;
    readonly blockAfterDays: number;
    readonly toleranceDays: number;
  })[];
  readonly integrators?: readonly { readonly id: string; readonly name: string }[];
  readonly comodatoVersions?: readonly {
    readonly id: string;
    readonly version: number;
    readonly effectiveFrom: Date;
    readonly validTo: Date | null;
    readonly notes: string | null;
    readonly _count?: { readonly entries: number };
  }[];
};
