import type { AccountDto, AssetDto } from '@/app/painel/consumidores/dto';
import {
  collectHardwareMetrics,
  collectServiceMetrics,
  collectWorkflowBadges,
  pluralCount,
  type AccountBadgeTone,
  type AccountStatusBadge,
} from './account-status-metrics';

export type { AccountBadgeTone, AccountStatusBadge };

export type AccountOperationalSummary = {
  readonly equipmentCount: number;
  readonly serviceCount: number;
  readonly hasPending: boolean;
  readonly badges: readonly AccountStatusBadge[];
};

function filterValidAssets(assets: readonly AssetDto[]): readonly AssetDto[] {
  const replacedIds = new Set(
    assets.filter((asset) => asset.replacedByItemId !== null).map((asset) => asset.id),
  );
  return assets.filter(
    (asset) =>
      asset.replacedByItemId === null &&
      asset.productActive &&
      (!asset.parentItemId || !replacedIds.has(asset.parentItemId)),
  );
}

function appendReadinessBadges(
  badges: AccountStatusBadge[],
  hasWorkflowPending: boolean,
  readyForFirstBoleto: number,
  readyToActivate: number,
) {
  if (hasWorkflowPending) return;
  if (readyForFirstBoleto > 0) {
    badges.push({
      id: 'ready-boleto',
      label: pluralCount(readyForFirstBoleto, '1 pronto p/ 1º boleto', `${readyForFirstBoleto} prontos p/ 1º boleto`),
      tone: 'accent',
    });
    return;
  }
  if (readyToActivate > 0) {
    badges.push({
      id: 'ready-hw',
      label: pluralCount(readyToActivate, '1 equip. pronto p/ ativar', `${readyToActivate} equip. prontos p/ ativar`),
      tone: 'accent',
    });
  }
}

export function summarizeAccountOperationalStatus(account: AccountDto): AccountOperationalSummary {
  const validAssets = filterValidAssets(account.items);
  const hardwareAssets = validAssets.filter((asset) => asset.isHardware);
  const serviceAssets = validAssets.filter((asset) => !asset.isHardware);
  const workflow = collectWorkflowBadges(account, validAssets);
  const hw = collectHardwareMetrics(hardwareAssets);
  const svc = collectServiceMetrics(serviceAssets);
  const badges: AccountStatusBadge[] = [];

  if (svc.blocked > 0) {
    badges.push({ id: 'blocked', label: pluralCount(svc.blocked, '1 licença bloqueada', `${svc.blocked} licenças bloqueadas`), tone: 'danger' });
  }
  badges.push(...workflow.badges);
  if (hw.awaitingShipment > 0) badges.push({ id: 'hw-shipment', label: `${hw.awaitingShipment} equip. aguardando remessa`, tone: 'pending' });
  if (hw.awaitingSerial > 0) badges.push({ id: 'hw-serial', label: `${hw.awaitingSerial} equip. aguardando S/N`, tone: 'pending' });
  appendReadinessBadges(badges, workflow.hasWorkflowPending, svc.readyForFirstBoleto, hw.readyToActivate);
  if (svc.active > 0) badges.push({ id: 'active', label: pluralCount(svc.active, '1 licença ativa', `${svc.active} licenças ativas`), tone: 'active' });
  if (svc.disabled > 0) badges.push({ id: 'disabled', label: pluralCount(svc.disabled, '1 serviço desligado', `${svc.disabled} serviços desligados`), tone: 'muted' });
  if (account.enabledWithoutPrice > 0) badges.push({ id: 'no-price', label: `${account.enabledWithoutPrice} sem preço`, tone: 'pending' });
  if (hardwareAssets.length === 0 && serviceAssets.length === 0 && badges.length === 0) {
    badges.push({ id: 'empty', label: 'Sem equipamentos ou serviços', tone: 'muted' });
  }

  const hasHardwarePending = hw.awaitingShipment > 0 || hw.awaitingSerial > 0;
  return {
    equipmentCount: hardwareAssets.length,
    serviceCount: serviceAssets.length,
    hasPending: workflow.hasWorkflowPending || svc.blocked > 0 || hasHardwarePending || account.enabledWithoutPrice > 0,
    badges,
  };
}
