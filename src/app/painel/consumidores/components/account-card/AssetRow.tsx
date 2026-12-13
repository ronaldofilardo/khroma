'use client';

import type { FC } from 'react';
import { useState } from 'react';
import type { AssetRowProps } from '@/app/painel/consumidores/types/account-card-props';
import { EditAssetModal } from './modals/EditAssetModal';
import { ConfirmDeleteModal } from './modals/ConfirmDeleteModal';
import { AssetActions } from './asset-actions';
import { AssetBadges } from './AssetBadges';

export const AssetRow: FC<AssetRowProps> = ({
  asset,
  childCount = 0,
  canManage = false,
  isChild = false,
  hideProductLabel = false,
  onEdit,
  onDelete,
  onReplace,
  onAssignSerial,
  onRequestShipment,
}) => {
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  return (
    <>
      <div
        className={`rounded border text-sm transition ${
          isChild
            ? 'border-[var(--status-info-border)] bg-[var(--status-info-surface)] p-2.5 text-xs'
            : 'border-[var(--border-default)] bg-[var(--surface-inset)] p-3'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <AssetBadges asset={asset} isChild={isChild} hideProductLabel={hideProductLabel} />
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
            onAssignSerial={onAssignSerial}
            onRequestShipment={onRequestShipment}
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
