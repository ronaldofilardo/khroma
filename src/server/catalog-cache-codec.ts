import type { ServiceLinkKind } from '@prisma/client';

type DecimalValue = { toString(): string } | string;
type DateValue = Date | string;
type RawPriceRecord = {
  readonly id: string; readonly productId: string; readonly termMonths: number;
  readonly amount: DecimalValue; readonly validFrom: DateValue; readonly validTo: DateValue | null;
  readonly product: { readonly code: string; readonly name: string };
};
type RawPolicyRecord = {
  readonly id: string; readonly version: number; readonly blockAfterDays: number;
  readonly toleranceDays: number; readonly validFrom: DateValue; readonly validTo: DateValue | null;
};
type RawComodatoVersionRecord = {
  readonly id: string; readonly version: number; readonly effectiveFrom: DateValue;
  readonly validTo: DateValue | null; readonly notes: string | null; readonly _count?: { readonly entries: number };
};
type RawCatalogProductRecord = {
  readonly id: string; readonly code: string; readonly name: string; readonly description: string | null;
  readonly active: boolean; readonly isHardware: boolean; readonly hasComodato: boolean;
  readonly comodatoMonths: number | null; readonly equipmentPrice: DecimalValue | null;
  readonly hardwareServiceLinks?: readonly {
    readonly serviceId: string; readonly kind: ServiceLinkKind;
    readonly service?: { readonly id: string; readonly code: string; readonly name: string } | null;
  }[];
};
type RawPartnerPriceRecord = {
  readonly id?: string; readonly termMonths?: number; readonly amount: DecimalValue;
  readonly validFrom: DateValue; readonly validTo: DateValue | null;
};
type RawPartnerProductRecord = {
  readonly id: string; readonly code: string; readonly name: string;
  readonly description?: string | null; readonly isHardware?: boolean; readonly hasComodato?: boolean;
  readonly licensePrices?: readonly RawPartnerPriceRecord[];
  readonly hardwareServiceLinks?: readonly {
    readonly kind: ServiceLinkKind;
    readonly service?: {
      readonly id: string; readonly code: string; readonly name: string; readonly active: boolean;
      readonly licensePrices?: readonly RawPartnerPriceRecord[];
    } | null;
  }[];
};

const toIso = (val: DateValue | null | undefined): string | null => (val == null ? null : val instanceof Date ? val.toISOString() : val);
const toDate = (val: DateValue): Date => (val instanceof Date ? val : new Date(val));
const toOptDate = (val: DateValue | null): Date | null => (val === null ? null : toDate(val));
const serializePrice = <T extends { readonly amount: DecimalValue; readonly validFrom: DateValue; readonly validTo: DateValue | null }>(rec: T) =>
  ({ ...rec, amount: String(rec.amount), validFrom: toIso(rec.validFrom) as string, validTo: toIso(rec.validTo) });
const rehydrateDates = <T extends { readonly validFrom: DateValue; readonly validTo: DateValue | null }>(rec: T) =>
  ({ ...rec, validFrom: toDate(rec.validFrom), validTo: toOptDate(rec.validTo) });

export function serializeCatalogSlice(raw: {
  readonly products: readonly RawCatalogProductRecord[]; readonly prices: readonly RawPriceRecord[];
  readonly policies: readonly RawPolicyRecord[]; readonly comodatoVersions: readonly RawComodatoVersionRecord[];
}) {
  return {
    products: raw.products.map((prod) => ({
      ...prod, equipmentPrice: prod.equipmentPrice === null ? null : String(prod.equipmentPrice),
      hardwareServiceLinks: (prod.hardwareServiceLinks ?? []).map((link) => ({ serviceId: link.serviceId, kind: link.kind, service: link.service ?? undefined })),
    })),
    prices: raw.prices.map(serializePrice),
    policies: raw.policies.map((policy) => ({ ...policy, validFrom: toIso(policy.validFrom) as string, validTo: toIso(policy.validTo) })),
    comodatoVersions: raw.comodatoVersions.map((ver) => ({ ...ver, effectiveFrom: toIso(ver.effectiveFrom) as string, validTo: toIso(ver.validTo), _count: { entries: ver._count?.entries ?? 0 } })),
  };
}

export function rehydrateCatalogSlice(serialized: ReturnType<typeof serializeCatalogSlice>) {
  const prices = serialized.prices.map(rehydrateDates);
  const pricesByProduct = new Map<string, typeof prices>();
  for (const price of prices) {
    const bucket = pricesByProduct.get(price.productId);
    if (bucket) bucket.push(price);
    else pricesByProduct.set(price.productId, [price]);
  }
  return {
    products: serialized.products.map((prod) => ({
      ...prod, licensePrices: pricesByProduct.get(prod.id) ?? [],
      hardwareServiceLinks: prod.hardwareServiceLinks.map((link) => ({ ...link, service: link.service ? { ...link.service, licensePrices: pricesByProduct.get(link.service.id) ?? [] } : undefined })),
    })),
    prices,
    policies: serialized.policies.map(rehydrateDates),
    comodatoVersions: serialized.comodatoVersions.map((ver) => ({ ...ver, effectiveFrom: toDate(ver.effectiveFrom), validTo: toOptDate(ver.validTo) })),
  };
}

export function serializePartnerProducts(rows: readonly RawPartnerProductRecord[]) {
  return rows.map((prod) => ({
    id: prod.id, code: prod.code, name: prod.name, description: prod.description ?? null,
    isHardware: Boolean(prod.isHardware), hasComodato: Boolean(prod.hasComodato),
    licensePrices: (prod.licensePrices ?? []).map(serializePrice),
    hardwareServiceLinks: (prod.hardwareServiceLinks ?? []).flatMap((link) =>
      link.service ? [{ kind: link.kind, service: { ...link.service, licensePrices: (link.service.licensePrices ?? []).map(serializePrice) } }] : [],
    ),
  }));
}

export function rehydratePartnerProducts(serialized: ReturnType<typeof serializePartnerProducts>) {
  return serialized.map((prod) => ({
    ...prod, licensePrices: prod.licensePrices.map(rehydrateDates),
    hardwareServiceLinks: prod.hardwareServiceLinks.map((link) => ({ kind: link.kind, service: { ...link.service, licensePrices: link.service.licensePrices.map(rehydrateDates) } })),
  }));
}
