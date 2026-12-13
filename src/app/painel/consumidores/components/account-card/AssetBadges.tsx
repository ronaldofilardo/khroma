'use client';

import type { AssetRowProps } from '@/app/painel/consumidores/types/account-card-props';
import { isNonBillableThirdPartyHardware } from '@/modules/contracts/domain/third-party-hardware';
import { StatusBadge } from './StatusBadge';

export function AssetBadges({
  asset,
  isChild,
  hideProductLabel = false,
}: {
  readonly asset: AssetRowProps['asset'];
  readonly isChild: boolean;
  readonly hideProductLabel?: boolean;
}) {
  const isThirdPartyHost = isNonBillableThirdPartyHardware(asset);
  const isAwaitingShipment =
    asset.isHardware &&
    asset.hasComodato &&
    asset.productActive &&
    !asset.serialNumber &&
    asset.replacedByItemId === null &&
    !asset.openRequest;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {isChild && <span className="font-bold text-[var(--status-info-text)]">↳</span>}
      <StatusBadge
        status={asset.status}
        activationStatus={asset.activationStatus}
        isThirdPartyHost={isThirdPartyHost}
      />
      <span className="font-semibold text-[var(--text-primary)]">{asset.description}</span>
      {asset.serialNumber && (
        <span className="rounded-md border border-[var(--status-info-border)] bg-[var(--status-info-surface)] px-2 py-0.5 font-mono text-xs font-semibold tracking-wide text-[var(--status-info-text)]">
          S/N: {asset.serialNumber}
        </span>
      )}
      {isAwaitingShipment && (
        <span className="rounded border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--status-pending-text)]">
          📦 Aguardando remessa
        </span>
      )}
      {!hideProductLabel && (
        <span className="text-xs text-[var(--text-secondary)]">{asset.productLabel}</span>
      )}
      {asset.replacedByItemId !== null && (
        <span className="rounded bg-[var(--status-pending-surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--status-pending-text)]">
          Equipamento substituído — histórico preservado
        </span>
      )}
      {isChild && (
        <span className="rounded bg-[var(--status-info-surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--status-info-text)]">
          Serviço Acoplado
        </span>
      )}
      {isChild && !asset.parentIsActive && (
        <span className="rounded bg-[var(--status-pending-surface)] px-1.5 py-0.5 text-[10px] text-[var(--status-pending-text)]">
          Equipamento pai inativo
        </span>
      )}
    </div>
  );
}
