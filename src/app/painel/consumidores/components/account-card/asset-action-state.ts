import type { AssetDto } from '@/app/painel/consumidores/dto';
import { isNonBillableThirdPartyHardware } from '@/modules/contracts/domain/third-party-hardware';
import { formatMoney } from '@/app/painel/consumidores/utils/formatters';

export function canShowAssetToggle(asset: AssetDto): boolean {
  if (isNonBillableThirdPartyHardware(asset)) return false;
  if (asset.isSystemManaged || asset.replacedByItemId !== null || !asset.parentIsActive) return false;
  if (asset.status === 'LIGADO') return true;
  if (asset.isHardware) return false;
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
  if (isNonBillableThirdPartyHardware(asset)) return 'Equipamento próprio (sem comodato)';
  if (asset.currentPrice !== null) {
    return asset.isHardware && asset.hasComodato
      ? `Comodato ${formatMoney(asset.currentPrice)}/mês`
      : `${formatMoney(asset.currentPrice)}/mês`;
  }
  return 'sem preço vigente';
}
