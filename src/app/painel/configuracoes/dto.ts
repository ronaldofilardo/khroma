import { decryptField } from '@/lib/encrypt';
import { maskCnpj } from '@/lib/mask';
import {
  findCurrentLicensePrice,
  isVigent,
  type ParticipationRule,
} from '@/modules/catalog/domain/catalog-rules';

/**
 * DTOs serializáveis das configurações (Sprint B).
 * O servidor converte Decimal e Date em primitivos antes de passar aos
 * componentes de cliente; documento exibido sempre mascarado (SB-17).
 */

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
  readonly hasComodato: boolean;
  readonly comodatoMonths: number | null;
  readonly active: boolean;
  readonly hasCurrentPrice: boolean;
  readonly baseServiceId?: string | null;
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
};

type DecimalLike = { toString(): string };

type RawVigency = { readonly validFrom: Date; readonly validTo: Date | null };

type RawCatalog = {
  readonly products: readonly {
    readonly id: string;
    readonly code: string;
    readonly name: string;
    readonly description: string | null;
    readonly isHardware: boolean;
    readonly hasComodato: boolean;
    readonly comodatoMonths: number | null;
    readonly active: boolean;
    readonly licensePrices: readonly RawVigency[];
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
};

function productLabel(product: { readonly code: string; readonly name: string }): string {
  return `${product.code} — ${product.name}`;
}

function maskStoredDocument(documentEncrypted: string | null): string | null {
  if (documentEncrypted === null) return null;
  try {
    return maskCnpj(decryptField(documentEncrypted));
  } catch {
    return '***';
  }
}

function mapRawProduct(product: RawCatalog['products'][number], now: Date): ProductDto {
  const serviceLinks: ProductServiceLinkDto[] = (product.hardwareServiceLinks ?? []).map((link) => {
    const srvPrice = link.service?.licensePrices ? findCurrentLicensePrice(link.service.licensePrices, now) : null;
    return {
      serviceId: link.serviceId,
      serviceCode: link.service?.code ?? '',
      serviceName: link.service?.name ?? '',
      kind: link.kind === 'OBRIGATORIO' ? 'OBRIGATORIO' : 'OPCIONAL',
      currentPrice: srvPrice ? Number(String(srvPrice.amount)) : null,
    };
  });
  const baseService = serviceLinks.find((serviceLink) => serviceLink.kind === 'OBRIGATORIO');
  const optionalServiceIds = serviceLinks
    .filter((serviceLink) => serviceLink.kind === 'OPCIONAL')
    .map((serviceLink) => serviceLink.serviceId);

  return {
    id: product.id,
    code: product.code,
    name: product.name,
    description: product.description,
    isHardware: product.isHardware ?? false,
    hasComodato: product.hasComodato ?? false,
    comodatoMonths: product.comodatoMonths ?? null,
    active: product.active,
    hasCurrentPrice: findCurrentLicensePrice(product.licensePrices, now) !== null,
    baseServiceId: baseService?.serviceId ?? null,
    associatedServiceIds: optionalServiceIds,
    serviceLinks,
    inventorySerials: (product.equipmentInventories ?? []).map((inv) => ({
      id: inv.id,
      serialNumber: inv.serialNumber,
      status: inv.status,
      assignedOrgId: inv.assignedOrgId,
      assignedOrgName: inv.assignedOrg?.name,
      consumerAccountName: inv.currentConsumerAccount?.name ?? null,
    })),
  };
}

export function toCatalogDto(raw: RawCatalog, now: Date): CatalogDto {
  const products: ProductDto[] = raw.products.map((product) => mapRawProduct(product, now));

  const companies: CompanyDto[] = raw.companies.map((company) => ({
    id: company.id,
    name: company.name,
    documentMasked: maskStoredDocument(company.documentEncrypted),
    active: company.active,
  }));

  const links: LinkDto[] = raw.links.map((link) => ({
    id: link.id,
    productId: link.productId,
    companyId: link.companyId,
    productCode: link.product.code,
    productLabel: productLabel(link.product),
    companyName: link.company.name,
    repassAmount: Number(String(link.repassAmount ?? 0)),
    validFrom: link.validFrom.toISOString(),
    validTo: link.validTo === null ? null : link.validTo.toISOString(),
    vigent: isVigent(link, now),
  }));

  const prices: PriceDto[] = raw.prices.map((price) => ({
    id: price.id,
    productId: price.productId,
    productLabel: productLabel(price.product),
    amount: Number(String(price.amount)),
    validFrom: price.validFrom.toISOString(),
    validTo: price.validTo === null ? null : price.validTo.toISOString(),
    vigent: isVigent(price, now),
  }));

  const participations: ParticipationDto[] = raw.participations.map((participation) => {
    const rule: ParticipationRule = {
      validFrom: participation.validFrom,
      validTo: participation.validTo,
      status: participation.status === 'APROVADA' ? 'APROVADA' : 'RASCUNHO',
    };
    return {
      id: participation.id,
      productId: participation.productId,
      productLabel: productLabel(participation.product),
      actor: participation.actor,
      role: participation.role,
      sharePercent: Number(String(participation.sharePercent)),
      shareAmount:
        participation.shareAmount !== null && participation.shareAmount !== undefined
          ? Number(String(participation.shareAmount))
          : 0,
      status: participation.status,
      validFrom: participation.validFrom.toISOString(),
      validTo: participation.validTo === null ? null : participation.validTo.toISOString(),
      usable: isVigent(rule, now) && rule.status === 'APROVADA',
    };
  });

  const policies: PolicyDto[] = raw.policies.map((policy) => ({
    id: policy.id,
    version: policy.version,
    blockAfterDays: policy.blockAfterDays,
    toleranceDays: policy.toleranceDays,
    validFrom: policy.validFrom.toISOString(),
    validTo: policy.validTo === null ? null : policy.validTo.toISOString(),
    vigent: isVigent(policy, now),
  }));

  return {
    products,
    companies,
    links,
    prices,
    participations,
    policies,
    integrators: raw.integrators ?? [],
  };
}
