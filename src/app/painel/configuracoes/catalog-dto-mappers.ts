import { decryptField } from '@/lib/encrypt';
import { maskCnpj } from '@/lib/mask';
import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-vigency-rules';
import type { ProductDto, ProductServiceLinkDto } from '@/app/painel/configuracoes/dto';
import type { RawCatalog } from '@/app/painel/configuracoes/raw-catalog-types';

/** Rotinas de mapeamento bruto → DTO do catálogo (Sprint B). */

export function productLabel(product: { readonly code: string; readonly name: string }): string {
  return `${product.code} — ${product.name}`;
}

/** Documento armazenado criptografado → máscara de CNPJ (SB-17). */
export function maskStoredDocument(documentEncrypted: string | null): string | null {
  if (documentEncrypted === null) return null;
  try {
    return maskCnpj(decryptField(documentEncrypted));
  } catch {
    return '***';
  }
}

function toTermPrices(
  licensePrices: RawCatalog['products'][number]['licensePrices'],
  now: Date,
) {
  const p24 = findCurrentLicensePrice(licensePrices, now, 24);
  const p36 = findCurrentLicensePrice(licensePrices, now, 36);
  const p48 = findCurrentLicensePrice(licensePrices, now, 48);
  return {
    hasCurrentPrice: p24 !== null,
    pricesByTerm: {
      24: p24?.amount !== undefined ? Number(String(p24.amount)) : null,
      36: p36?.amount !== undefined ? Number(String(p36.amount)) : null,
      48: p48?.amount !== undefined ? Number(String(p48.amount)) : null,
    },
  };
}

export function mapRawProduct(product: RawCatalog['products'][number], now: Date): ProductDto {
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
  const baseServiceIds = serviceLinks
    .filter((serviceLink) => serviceLink.kind === 'OBRIGATORIO')
    .map((serviceLink) => serviceLink.serviceId);
  const optionalServiceIds = serviceLinks
    .filter((serviceLink) => serviceLink.kind === 'OPCIONAL')
    .map((serviceLink) => serviceLink.serviceId);

  const { hasCurrentPrice, pricesByTerm } = toTermPrices(product.licensePrices, now);

  return {
    id: product.id,
    code: product.code,
    name: product.name,
    description: product.description,
    isHardware: product.isHardware ?? false,
    hasComodato: product.hasComodato ?? false,
    comodatoMonths: product.comodatoMonths ?? null,
    equipmentPrice:
      product.equipmentPrice !== undefined && product.equipmentPrice !== null
        ? Number(String(product.equipmentPrice))
        : null,
    active: product.active,
    hasCurrentPrice,
    pricesByTerm,
    baseServiceIds,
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
