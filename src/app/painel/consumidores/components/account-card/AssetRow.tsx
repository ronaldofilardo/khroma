'use client';

import type { FC } from 'react';
import type { AssetRowProps } from '@/app/painel/consumidores/types/account-card-props';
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
  onAddService,
}) => {
  return (
    <div
      className={
        isChild
          ? 'rounded border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-2 text-xs'
          : 'px-3 py-2.5 text-sm'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <AssetBadges asset={asset} isChild={isChild} hideProductLabel={hideProductLabel} />
        <AssetActions
          asset={asset}
          canManage={canManage}
          onEdit={() => onEdit?.(asset)}
          onDelete={() => onDelete?.(asset, childCount)}
          onReplace={onReplace}
          onAssignSerial={onAssignSerial}
          onRequestShipment={onRequestShipment}
          onAddService={onAddService}
        />
      </div>
    </div>
  );
};
