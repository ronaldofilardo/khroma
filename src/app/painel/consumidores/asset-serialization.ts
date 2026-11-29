import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-vigency-rules';
import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';
import type { AssetDto } from '@/app/painel/consumidores/dto';
import type { RawAsset } from '@/app/painel/consumidores/raw-panel-types';

/** Converte um item bruto em `AssetDto`, apurando o preço vigente do produto. */
export function toAssetDto(raw: RawAsset, now: Date): AssetDto {
  const price = raw.product.licensePrices
    ? findCurrentLicensePrice(raw.product.licensePrices, now)
    : null;

  return {
    id: raw.id,
    productId: raw.productId,
    productCode: raw.product.code,
    productActive: raw.product.active,
    parentItemId: raw.parentItemId ?? null,
    parentIsActive: raw.parentItemId == null,
    equipmentComboId: raw.equipmentCombo?.id ?? null,
    equipmentComboName: raw.equipmentCombo?.name ?? null,
    replacedByItemId: raw.replacedByItemId ?? null,
    isSystemManaged: raw.product.code === CRM_APP_SERVICE_CODE,
    description: raw.description,
    serialNumber: raw.serialNumber ?? null,
    productLabel: `${raw.product.code} — ${raw.product.name}`,
    isHardware: Boolean(raw.product.isHardware),
    status: raw.status === 'LIGADO' ? 'LIGADO' : 'DESLIGADO',
    currentPrice: price === null ? null : Number(String(price.amount)),
    enabledAt: raw.enabledAt === null ? null : raw.enabledAt.toISOString(),
    disabledAt: raw.disabledAt === null ? null : raw.disabledAt.toISOString(),
  };
}
