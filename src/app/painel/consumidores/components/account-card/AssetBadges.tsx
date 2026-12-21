'use client';

import type { AssetRowProps } from '@/app/painel/consumidores/types/account-card-props';
import { isNonBillableThirdPartyHardware } from '@/modules/contracts/domain/third-party-hardware';
import { StatusBadge } from './StatusBadge';
import { AssetLocationPill } from '../location/AssetLocationPill';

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
  const showProductTag = !hideProductLabel && !isChild;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <StatusBadge
        status={asset.status}
        activationStatus={asset.activationStatus}
        isThirdPartyHost={isThirdPartyHost}
        isHardware={asset.isHardware}
        hasSerial={Boolean(asset.serialNumber)}
        hasComodato={asset.hasComodato}
        linkedServiceState={asset.linkedServiceState}
      />
      <span className="font-semibold text-[var(--text-primary)]">{asset.description}</span>
      {isChild && (
        <span className="font-mono text-[11px] text-[var(--text-muted)]">({asset.productCode})</span>
      )}
      {asset.serialNumber && (
        <span className="rounded-md border border-[var(--status-info-border)] bg-[var(--status-info-surface)] px-2 py-0.5 font-mono text-xs font-semibold tracking-wide text-[var(--status-info-text)]">
          S/N: {asset.serialNumber}
        </span>
      )}
      {asset.bundleComponentSerials && asset.bundleComponentSerials.length > 0 && (
        <span className="rounded-md border border-[var(--status-active-border)] bg-[var(--status-active-surface)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--status-active-text)]">
          +{asset.bundleComponentSerials.length} câmera(s): {asset.bundleComponentSerials.join(', ')}
        </span>
      )}
      {asset.isHardware && !isChild && asset.replacedByItemId === null && (
        <AssetLocationPill location={asset.locationSummary} assetId={asset.id} />
      )}
      {showProductTag && (
        <span className="text-xs text-[var(--text-secondary)]">{asset.productLabel}</span>
      )}
      {asset.replacedByItemId !== null && (
        <span className="rounded bg-[var(--status-pending-surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--status-pending-text)]">
          Substituído
        </span>
      )}
      {isChild && !asset.parentIsActive && (
        <span className="rounded bg-[var(--status-pending-surface)] px-1.5 py-0.5 text-[10px] text-[var(--status-pending-text)]">
          Aguardando S/N do equipamento
        </span>
      )}
    </div>
  );
}
