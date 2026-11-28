'use client';

import type { FC } from 'react';
import type { AssetDto } from '@/app/painel/consumidores/dto';
import type { AccountAssetsListProps } from '@/app/painel/consumidores/types/account-card';
import { Text } from '@/design-system/typography/text';
import { AssetRow } from './AssetRow';

export const AccountAssetsList: FC<AccountAssetsListProps> = ({
  items,
  canManage,
  onEdit,
  onDelete,
}) => {
  const parentAssets = items.filter((asset: AssetDto) => asset.parentItemId === null);

  if (parentAssets.length === 0) {
    return <Text tone="muted">Nenhum ativo vinculado ainda.</Text>;
  }

  return (
    <div className="flex flex-col gap-2">
      <Text tone="muted" className="text-xs font-semibold uppercase tracking-wider">
        Ativos vinculados ({items.length})
      </Text>
      {parentAssets.map((parentAsset: AssetDto) => {
        const childServices = items.filter(
          (asset: AssetDto) => asset.parentItemId === parentAsset.id,
        );
        return (
          <div key={parentAsset.id} className="flex flex-col gap-1.5">
            <AssetRow
              asset={parentAsset}
              childCount={childServices.length}
              canManage={canManage}
              onEdit={onEdit}
              onDelete={onDelete}
            />
            {childServices.length > 0 && (
              <div className="ml-5 flex flex-col gap-1.5 border-l-2 border-indigo-500/30 pl-3 pt-0.5">
                {childServices.map((child: AssetDto) => (
                  <AssetRow
                    key={child.id}
                    asset={child}
                    canManage={canManage}
                    isChild
                    onEdit={onEdit}
                    onDelete={onDelete}
                  />
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};