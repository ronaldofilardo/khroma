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
  onReplace,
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
      {renderAssetGroups(parentAssets, items, {
        canManage,
        onEdit,
        onDelete,
        onReplace,
      })}
    </div>
  );
};

function renderAssetGroups(
  parentAssets: readonly AssetDto[],
  items: readonly AssetDto[],
  handlers: Pick<AccountAssetsListProps, 'canManage' | 'onEdit' | 'onDelete' | 'onReplace'>,
) {
  const renderedCombos = new Set<string>();

  return parentAssets.map((asset) => {
    if (asset.equipmentComboId === null) {
      return (
        <AssetWithServices key={asset.id} asset={asset} items={items} handlers={handlers} />
      );
    }

    if (renderedCombos.has(asset.equipmentComboId)) return null;
    renderedCombos.add(asset.equipmentComboId);
    const members = parentAssets.filter(
      (member) => member.equipmentComboId === asset.equipmentComboId,
    );
    const equipment = members.filter((member) => member.isHardware);
    const services = members.filter((member) => !member.isHardware);
    return (
      <section
        key={asset.equipmentComboId}
        className="flex flex-col gap-2 rounded-lg border border-indigo-500/25 bg-indigo-500/5 p-3"
      >
        <h3 className="text-xs font-bold uppercase tracking-wide text-indigo-300">
          Combo — {asset.equipmentComboName ?? 'Equipamentos'}
        </h3>
        {equipment.map((member) => (
          <AssetWithServices
            key={member.id}
            asset={member}
            items={items}
            handlers={handlers}
          />
        ))}
        {services.length > 0 && (
          <div className="flex flex-col gap-1.5 border-t border-indigo-500/20 pt-2">
            <h4 className="text-[10px] font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
              Serviços do combo
            </h4>
            {services.map((service) => (
              <AssetRow
                key={service.id}
                asset={service}
                canManage={handlers.canManage}
                onEdit={handlers.onEdit}
                onDelete={handlers.onDelete}
                onReplace={handlers.onReplace}
              />
            ))}
          </div>
        )}
      </section>
    );
  });
}

function AssetWithServices({
  asset,
  items,
  handlers,
}: {
  readonly asset: AssetDto;
  readonly items: readonly AssetDto[];
  readonly handlers: Pick<AccountAssetsListProps, 'canManage' | 'onEdit' | 'onDelete' | 'onReplace'>;
}) {
  const childServices = items.filter((service) => service.parentItemId === asset.id);
  return (
    <div className="flex flex-col gap-1.5">
      <AssetRow
        asset={asset}
        childCount={childServices.length}
        canManage={handlers.canManage}
        onEdit={handlers.onEdit}
        onDelete={handlers.onDelete}
        onReplace={handlers.onReplace}
      />
      {childServices.length > 0 && (
        <div className="ml-5 flex flex-col gap-1.5 border-l-2 border-indigo-500/30 pl-3 pt-0.5">
          {childServices.map((child) => (
            <AssetRow
              key={child.id}
              asset={child}
              canManage={handlers.canManage}
              isChild
              onEdit={handlers.onEdit}
              onDelete={handlers.onDelete}
              onReplace={handlers.onReplace}
            />
          ))}
        </div>
      )}
    </div>
  );
}