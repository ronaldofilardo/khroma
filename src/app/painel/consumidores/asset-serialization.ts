import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-vigency-rules';
import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';
import { formatThirdPartyProductLabel } from '@/modules/contracts/domain/third-party-hardware';
import type { ActivationStatus } from '@/modules/billing/domain/activation-status-rules';
import type { AssetDto } from '@/app/painel/consumidores/dto';
import type { RawAsset } from '@/app/painel/consumidores/raw-panel-types';
import { toAssetLocationSummary } from './asset-location-serialization';

function toActivationStatus(value: string | null | undefined): ActivationStatus {
  if (value === 'ATIVO' || value === 'BLOQUEADO' || value === 'DESATIVADO' || value === 'AGUARDANDO_LOCALIZACAO') return value;
  return 'AGUARDANDO_PAGAMENTO';
}

function buildBaseFields(raw: RawAsset) {
  return {
    id: raw.id,
    parentItemId: raw.parentItemId ?? null,
    parentIsActive: raw.parentItemId == null,
    equipmentKitId: raw.equipmentKit?.id ?? null,
    equipmentKitName: raw.equipmentKit?.name ?? null,
    replacedByItemId: raw.replacedByItemId ?? null,
    description: raw.description,
    serialNumber: raw.serialNumber ?? null,
    status: (raw.status === 'LIGADO' ? 'LIGADO' : 'DESLIGADO') as AssetDto['status'],
    activationStatus: toActivationStatus(raw.activationStatus),
    enabledAt: raw.enabledAt === null ? null : raw.enabledAt.toISOString(),
    disabledAt: raw.disabledAt === null ? null : raw.disabledAt.toISOString(),
    locationSummary: toAssetLocationSummary(raw),
  };
}

function resolveEstimatedComodatoInstallment(
  product: NonNullable<RawAsset['product']>,
  priceAmount: number | null,
  contractTermMonths: number,
): number | null {
  if (!product.isHardware || !(product.hasComodato ?? true)) return null;
  if (priceAmount !== null) return priceAmount;
  const equipPrice = product.equipmentPrice ? Number(String(product.equipmentPrice)) : null;
  const comodatoMonths = product.comodatoMonths ?? contractTermMonths;
  if (equipPrice === null || equipPrice <= 0 || comodatoMonths <= 0) return null;
  return Math.round((equipPrice / comodatoMonths) * 100) / 100;
}

/** Converte um item bruto em `AssetDto`, apurando o preço vigente do produto. */
export function toAssetDto(raw: RawAsset, now: Date, contractTermMonths = 24): AssetDto {
  const base = buildBaseFields(raw);
  if (raw.isThirdPartyHardware || raw.product === null) {
    return {
      ...base,
      productId: null,
      isThirdPartyHardware: true,
      productCode: 'TERCEIRO',
      productActive: true,
      isSystemManaged: false,
      productLabel: formatThirdPartyProductLabel(raw.thirdPartyName, raw.thirdPartyManufacturer),
      isHardware: true,
      hasComodato: false,
      currentPrice: null,
    };
  }

  const product = raw.product;
  const price = product.licensePrices
    ? findCurrentLicensePrice(product.licensePrices, now, contractTermMonths)
    : null;
  const currentPrice = price === null ? null : Number(String(price.amount));
  const estimatedComodatoInstallment = resolveEstimatedComodatoInstallment(
    product,
    currentPrice,
    contractTermMonths,
  );
  return {
    ...base,
    productId: raw.productId,
    isThirdPartyHardware: false,
    productCode: product.code,
    productActive: product.active,
    isSystemManaged: product.code === CRM_APP_SERVICE_CODE,
    productLabel: `${product.code} — ${product.name}`,
    isHardware: Boolean(product.isHardware),
    hasComodato: product.hasComodato ?? true,
    currentPrice,
    estimatedComodatoInstallment,
  };
}
