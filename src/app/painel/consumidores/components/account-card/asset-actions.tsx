'use client';

import type { AssetRowProps } from '@/app/painel/consumidores/types/account-card-props';
import { ToggleAssetButton } from '@/app/painel/consumidores/components/toggle-asset-button';
import { OpenAssetRequestBadge } from './OpenAssetRequestBadge';
import { AssetPriceSummary } from './AssetPriceSummary';
import {
  canRemoveAsset,
  canShowAssetToggle,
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
  onAddService,
}: {
  readonly asset: AssetRowProps['asset'];
  readonly canManage: boolean;
  readonly onEdit: () => void;
  readonly onDelete: () => void;
  readonly onReplace?: AssetRowProps['onReplace'];
  readonly onAssignSerial?: AssetRowProps['onAssignSerial'];
  readonly onRequestShipment?: AssetRowProps['onRequestShipment'];
  readonly onAddService?: () => void;
}) {
  const canEdit = canManage && !asset.isSystemManaged && asset.replacedByItemId === null;
  const awaiting = isAwaitingHardwareSerial(asset, canManage);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <AssetPriceSummary asset={asset} canManage={canManage} />
      {canManage && canShowAssetToggle(asset) && <ToggleAssetButton asset={asset} />}
      {onAddService && (
        <button
          type="button"
          onClick={onAddService}
          className="rounded border border-[var(--status-info-border)] bg-[var(--status-info-surface)] px-2 py-1 text-xs font-semibold text-[var(--status-info-text)] hover:opacity-90"
        >
          + Serviço
        </button>
      )}
      {awaiting && (
        <div className="flex flex-wrap items-center gap-1.5 border-l border-[var(--border-default)] pl-2">
          <button
            type="button"
            onClick={() => onAssignSerial?.(asset)}
            className="rounded border border-[var(--status-active-border)] bg-[var(--status-active-surface)] px-2 py-1 text-xs font-semibold text-[var(--status-active-text)] hover:bg-[var(--status-active-surface)]"
          >
            Associar S/N
          </button>
          {asset.openRequest ? (
            <OpenAssetRequestBadge openRequest={asset.openRequest} />
          ) : (
            <button
              type="button"
              onClick={() => onRequestShipment?.(asset)}
              className="rounded border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] px-2 py-1 text-xs font-semibold text-[var(--status-pending-text)] hover:bg-[var(--status-pending-surface)]"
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
              className="rounded border border-[var(--status-pending-border)] px-2 py-1 text-xs text-[var(--status-pending-text)] hover:bg-[var(--status-pending-surface)]"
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
          {canRemoveAsset(asset) && (
            <button
              type="button"
              onClick={onDelete}
              className="rounded border border-[var(--status-danger-border)] px-2 py-1 text-xs text-[var(--status-danger-text)] hover:bg-[var(--status-danger-surface)]"
            >
              Remover
            </button>
          )}
        </div>
      )}
    </div>
  );
}
