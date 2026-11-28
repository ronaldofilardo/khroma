'use client';

import type { FC } from 'react';
import { useState } from 'react';
import type { AssetRowProps } from '@/app/painel/consumidores/types/account-card';
import { StatusBadge } from './StatusBadge';
import { ToggleAssetButton } from '@/app/painel/consumidores/components/toggle-asset-button';
import { formatMoney } from '@/app/painel/consumidores/utils/formatters';
import { EditAssetModal } from './modals/EditAssetModal';
import { ConfirmDeleteModal } from './modals/ConfirmDeleteModal';

export const AssetRow: FC<AssetRowProps> = ({
  asset,
  childCount = 0,
  canManage = false,
  isChild = false,
  onEdit,
  onDelete,
  onReplace,
}) => {
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  return (
    <>
      <div
        className={`rounded border text-sm transition ${
          isChild
            ? 'border-indigo-500/20 bg-indigo-500/5 p-2.5 text-xs'
            : 'border-[var(--border-default)] bg-[var(--surface-inset)] p-3'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {isChild && <span className="font-bold text-indigo-400">↳</span>}
            <StatusBadge status={asset.status} />
            <span className="font-semibold text-[var(--text-primary)]">{asset.description}</span>
            {asset.serialNumber && (
              <span className="rounded bg-indigo-500/15 border border-indigo-500/30 px-1.5 py-0.5 text-xs font-mono font-medium text-indigo-300">
                S/N: {asset.serialNumber}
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
          <AssetActions
            asset={asset}
            canManage={canManage}
            onEdit={() => {
              onEdit?.(asset);
              setIsEditOpen(true);
            }}
            onDelete={() => {
              onDelete?.(asset, childCount);
              setIsDeleteOpen(true);
            }}
            onReplace={onReplace}
          />
        </div>
      </div>

      {isEditOpen && asset && (
        <EditAssetModal
          asset={asset}
          isOpen={isEditOpen}
          onClose={() => setIsEditOpen(false)}
        />
      )}

      {isDeleteOpen && asset && (
        <ConfirmDeleteModal
          asset={asset}
          childCount={childCount}
          isOpen={isDeleteOpen}
          onClose={() => setIsDeleteOpen(false)}
        />
      )}
    </>
  );
};

function AssetActions({
  asset,
  canManage,
  onEdit,
  onDelete,
  onReplace,
}: {
  readonly asset: AssetRowProps['asset'];
  readonly canManage: boolean;
  readonly onEdit: () => void;
  readonly onDelete: () => void;
  readonly onReplace?: AssetRowProps['onReplace'];
}) {
  const canEdit = canManage && !asset.isSystemManaged && asset.replacedByItemId === null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 font-mono text-xs font-bold text-[var(--text-secondary)]">
        {asset.currentPrice !== null
          ? `${formatMoney(asset.currentPrice)}/mês`
          : 'sem preço vigente'}
      </span>
      {!asset.isSystemManaged &&
        asset.replacedByItemId === null &&
        asset.parentIsActive &&
        (asset.status === 'LIGADO' || (asset.productActive && asset.currentPrice !== null)) && (
          <ToggleAssetButton asset={asset} />
        )}
      {canEdit && (
        <div className="flex items-center gap-1 border-l border-[var(--border-default)] pl-2">
          {asset.equipmentComboId !== null && asset.isHardware && (
            <button
              type="button"
              onClick={() => onReplace?.(asset)}
              aria-label={`Substituir ${asset.description}`}
              className="rounded border border-amber-500/30 px-2 py-1 text-xs text-amber-300 hover:bg-amber-500/10"
            >
              Substituir
            </button>
          )}
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Editar ${asset.description}`}
            className="rounded border border-[var(--border-default)] bg-[var(--surface-card)] px-2 py-1 text-xs hover:bg-[var(--surface-inset)]"
          >
            Editar
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label={`Remover ${asset.description}`}
            className="rounded border border-rose-500/30 px-2 py-1 text-xs text-rose-400 hover:bg-rose-500/10"
          >
            Remover
          </button>
        </div>
      )}
    </div>
  );
}