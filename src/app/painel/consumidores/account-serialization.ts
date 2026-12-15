import {
  getAccountKindLabel,
  getContractedMonthlyTotal,
  getEnabledItemsWithoutPrice,
  getMonthlyBillingTotal,
} from '@/modules/contracts/domain/contracts-rules';
import {
  CRM_APP_SERVICE_CODE,
  isCrmManagedServiceCode,
} from '@/modules/contracts/domain/consumer-crm';
import { isNonBillableThirdPartyHardware } from '@/modules/contracts/domain/third-party-hardware';
import type { BaseAccountDto } from '@/app/painel/consumidores/dto';
import type { RawAccount } from '@/app/painel/consumidores/raw-panel-types';
import { resolveContractTermMonths } from '@/modules/catalog/domain/contract-term-rules';
import { toAssetDto } from './asset-serialization';

/**
 * Converte uma conta bruta em `AccountDto`: itens com pai ativo,
 * estado de exibição e apuração do faturamento mensal.
 */
export function toAccountDto(raw: RawAccount, now: Date): BaseAccountDto {
  const contractTermMonths = resolveContractTermMonths(raw.contractTermMonths);
  const mappedAssets = raw.items.map((asset) => toAssetDto(asset, now, contractTermMonths));
  const activeParentIds = new Set(
    mappedAssets
      .filter(
        (asset) =>
          asset.parentItemId === null &&
          asset.isHardware &&
          asset.productActive &&
          (asset.status === 'LIGADO' || asset.serialNumber !== null || asset.isThirdPartyHardware === true),
      )
      .map((asset) => asset.id),
  );
  const hasEligibleUse = mappedAssets.some(
    (asset) =>
      asset.status === 'LIGADO' &&
      asset.productActive &&
      !isNonBillableThirdPartyHardware(asset) &&
      asset.productCode !== CRM_APP_SERVICE_CODE &&
      (asset.parentItemId === null || activeParentIds.has(asset.parentItemId)),
  );
  const assets = mappedAssets.map((asset) => {
    const parentIsActive =
      asset.parentItemId === null || activeParentIds.has(asset.parentItemId);
    const shouldDisplayDisabled =
      !parentIsActive ||
      (asset.isSystemManaged && (!hasEligibleUse || !asset.productActive));
    return {
      ...asset,
      parentIsActive,
      status: shouldDisplayDisabled ? ('DESLIGADO' as const) : asset.status,
    };
  });
  const replacedIds = new Set(
    assets.filter((asset) => asset.replacedByItemId !== null).map((asset) => asset.id),
  );
  const hasContractedUse = assets.some(
    (asset) =>
      asset.replacedByItemId === null &&
      asset.productActive &&
      !isNonBillableThirdPartyHardware(asset) &&
      !isCrmManagedServiceCode(asset.productCode) &&
      (!asset.parentItemId || !replacedIds.has(asset.parentItemId)),
  );
  const contractedLines = assets
    .filter(
      (asset) =>
        asset.replacedByItemId === null &&
        asset.productActive &&
        !isNonBillableThirdPartyHardware(asset) &&
        (!isCrmManagedServiceCode(asset.productCode) || hasContractedUse) &&
        (!asset.parentItemId || !replacedIds.has(asset.parentItemId)),
    )
    .map((asset) => ({ status: asset.status, currentPrice: asset.currentPrice }));
  const billingLines = assets
    .filter(
      (asset) =>
        asset.status === 'LIGADO' &&
        asset.productActive &&
        !isNonBillableThirdPartyHardware(asset) &&
        (asset.productCode !== CRM_APP_SERVICE_CODE || hasEligibleUse) &&
        (asset.parentItemId === null || activeParentIds.has(asset.parentItemId)),
    )
    .map((asset) => ({
      status: asset.status,
      currentPrice: asset.currentPrice,
    }));
  return {
    id: raw.id,
    name: raw.name,
    kindLabel: getAccountKindLabel(raw.kind),
    dueDay: raw.dueDay,
    contractTermMonths,
    monthlyTotal: getMonthlyBillingTotal(billingLines),
    contractedTotal: getContractedMonthlyTotal(contractedLines),
    enabledWithoutPrice: getEnabledItemsWithoutPrice(billingLines),
    items: assets,
  };
}
