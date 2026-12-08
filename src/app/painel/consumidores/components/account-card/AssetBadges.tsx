'use client';

import type { AssetRowProps } from '@/app/painel/consumidores/types/account-card-props';
import { isNonBillableThirdPartyHardware } from '@/modules/contracts/domain/third-party-hardware';
import { StatusBadge } from './StatusBadge';

export function AssetBadges({
  asset,
  isChild,
}: {
  readonly asset: AssetRowProps['asset'];
  readonly isChild: boolean;
}) {
  const isThirdPartyHost = isNonBillableThirdPartyHardware(asset);
  const isAwaitingShipment =
    asset.isHardware && asset.hasComodato && asset.productActive && !asset.serialNumber && asset.replacedByItemId === null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {isChild && <span className="font-bold text-indigo-400">↳</span>}
      <StatusBadge status={asset.status} activationStatus={asset.activationStatus} isThirdPartyHost={isThirdPartyHost} />
      <span className="font-semibold text-[var(--text-primary)]">{asset.description}</span>
      {asset.serialNumber && (
        <span className="rounded-md border border-indigo-400/50 bg-indigo-500/20 px-2 py-0.5 text-xs font-mono font-semibold tracking-wide text-indigo-100">
          S/N: {asset.serialNumber}
        </span>
      )}
      {isAwaitingShipment && (
        <span className="rounded bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
          📦 Aguardando remessa
        </span>
      )}
      <span className="text-xs text-[var(--text-secondary)]">{asset.productLabel}</span>
      {asset.replacedByItemId !== null && (
        <span className="rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
          Equipamento substituído — histórico preservado
        </span>
      )}
      {isChild && (
        <span className="rounded bg-indigo-500/15 text-indigo-300 px-1.5 py-0.5 text-[10px] font-semibold">
          Serviço Acoplado
        </span>
      )}
      {isChild && !asset.parentIsActive && (
        <span className="rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] text-amber-300">
          Equipamento pai inativo
        </span>
      )}
    </div>
  );
}
