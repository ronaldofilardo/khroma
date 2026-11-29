'use client';

import type { FC } from 'react';
import { useState } from 'react';
import type { AssetRowProps } from '@/app/painel/consumidores/types/account-card-props';
import { StatusBadge } from './StatusBadge';
import { EditAssetModal } from './modals/EditAssetModal';
import { ConfirmDeleteModal } from './modals/ConfirmDeleteModal';
import { AssetActions } from './asset-actions';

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
            <StatusBadge status={asset.status} activationStatus={asset.activationStatus} />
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
