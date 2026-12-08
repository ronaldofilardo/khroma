'use client';

import type { AssetRowProps } from '@/app/painel/consumidores/types/account-card-props';
import { ToggleAssetButton } from '@/app/painel/consumidores/components/toggle-asset-button';
import { CancelRequestButton } from './cancel-request-button';
import {
  canShowAssetToggle,
  formatAssetPriceLabel,
  isAwaitingHardwareSerial,
} from './asset-action-state';

/** Preço vigente, ativação e ações de S/N, remessa, editar/substituir/remover. */
export function AssetActions({
  asset,
  canManage,
  onEdit,
  onDelete,
  onReplace,
  onAssignSerial,
  onRequestShipment,
}: {
  readonly asset: AssetRowProps['asset'];
  readonly canManage: boolean;
  readonly onEdit: () => void;
  readonly onDelete: () => void;
  readonly onReplace?: AssetRowProps['onReplace'];
  readonly onAssignSerial?: AssetRowProps['onAssignSerial'];
  readonly onRequestShipment?: AssetRowProps['onRequestShipment'];
}) {
  const canEdit = canManage && !asset.isSystemManaged && asset.replacedByItemId === null;
  const awaiting = isAwaitingHardwareSerial(asset, canManage);
  const priceLabel = formatAssetPriceLabel(asset);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 font-mono text-xs font-bold text-[var(--text-secondary)]">{priceLabel}</span>
      {canShowAssetToggle(asset) && <ToggleAssetButton asset={asset} />}
      {awaiting && (
        <div className="flex flex-wrap items-center gap-1.5 border-l border-[var(--border-default)] pl-2">
          <button
            type="button"
            onClick={() => onAssignSerial?.(asset)}
            className="rounded border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
          >
            Associar S/N
          </button>
          {asset.openRequest ? (
            <>
              <span className="rounded border border-indigo-500/30 bg-indigo-500/10 px-2 py-1 text-[10px] font-semibold text-indigo-300">
                🕓 Remessa solicitada
              </span>
              <CancelRequestButton requestId={asset.openRequest.id} />
            </>
          ) : (
            <button
              type="button"
              onClick={() => onRequestShipment?.(asset)}
              className="rounded border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-xs font-semibold text-amber-300 hover:bg-amber-500/20"
            >
              Solicitar remessa
            </button>
          )}
        </div>
      )}
      {canEdit && (
        <div className="flex items-center gap-1 border-l border-[var(--border-default)] pl-2">
          {asset.equipmentKitId !== null && asset.isHardware && (
            <button
              type="button"
              onClick={() => onReplace?.(asset)}
              className="rounded border border-amber-500/30 px-2 py-1 text-xs text-amber-300 hover:bg-amber-500/10"
            >
              Substituir
            </button>
          )}
          <button
            type="button"
            onClick={onEdit}
            className="rounded border border-[var(--border-default)] bg-[var(--surface-card)] px-2 py-1 text-xs hover:bg-[var(--surface-inset)]"
          >
            Editar
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="rounded border border-rose-500/30 px-2 py-1 text-xs text-rose-400 hover:bg-rose-500/10"
          >
            Remover
          </button>
        </div>
      )}
    </div>
  );
}
