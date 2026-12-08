import type { AssetDto } from '@/app/painel/consumidores/dto';
import { isNonBillableThirdPartyHardware } from '@/modules/contracts/domain/third-party-hardware';
import { formatMoney } from '@/app/painel/consumidores/utils/formatters';

export function canShowAssetToggle(asset: AssetDto): boolean {
  if (isNonBillableThirdPartyHardware(asset)) return false;
  if (asset.isSystemManaged || asset.replacedByItemId !== null || !asset.parentIsActive) return false;
  if (asset.status === 'LIGADO') return true;
  if (asset.isHardware && asset.productActive && !asset.serialNumber) return false;
  return asset.productActive && asset.currentPrice !== null;
}

export function isAwaitingHardwareSerial(asset: AssetDto, canManage: boolean): boolean {
  return (
    canManage &&
    asset.isHardware &&
    asset.hasComodato &&
    asset.productActive &&
    !asset.serialNumber &&
    asset.replacedByItemId === null
  );
}

export function formatAssetPriceLabel(asset: AssetDto): string {
  if (asset.currentPrice !== null) return `${formatMoney(asset.currentPrice)}/mês`;
  return isNonBillableThirdPartyHardware(asset)
    ? 'Equipamento próprio (sem comodato)'
    : 'sem preço vigente';
}
