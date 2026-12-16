import { isVigent } from '@/modules/catalog/domain/catalog-vigency-rules';
import type { ParticipationRule } from '@/modules/catalog/domain/catalog-participation-rules';
import type {
  CatalogDto,
  ComodatoVersionDto,
  CompanyDto,
  LinkDto,
  ParticipationDto,
  PolicyDto,
  PriceDto,
  ProductDto,
} from '@/app/painel/configuracoes/dto';
import type { RawCatalog } from '@/app/painel/configuracoes/raw-catalog-types';
import { mapRawProduct, maskStoredDocument, productLabel } from './catalog-dto-mappers';

/**
 * Serialização do catálogo bruto → `CatalogDto` (Sprint B).
 * Converte Decimal/Date em primitivos e aplica vigência e máscara de documento.
 */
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
    termMonths: price.termMonths ?? 24,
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

  const comodatoVersions: ComodatoVersionDto[] = (raw.comodatoVersions ?? []).map((ver) => ({
    id: ver.id,
    version: ver.version,
    effectiveFrom: ver.effectiveFrom.toISOString(),
    validTo: ver.validTo === null ? null : ver.validTo.toISOString(),
    notes: ver.notes ?? null,
    entriesCount: ver._count?.entries ?? 0,
  }));
  const currentComodatoVersion =
    comodatoVersions.find((ver) => ver.validTo === null) ?? comodatoVersions[0] ?? null;

  return {
    products,
    companies,
    links,
    prices,
    participations,
    policies,
    integrators: raw.integrators ?? [],
    comodatoVersions,
    currentComodatoVersion,
  };
}
