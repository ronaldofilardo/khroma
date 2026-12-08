'use client';

import type { FC } from 'react';
import type { AssetDto } from '@/app/painel/consumidores/dto';
import type { AccountAssetsListProps } from '@/app/painel/consumidores/types/account-card-props';
import { Text } from '@/design-system/typography/text';
import { AssetRow } from './AssetRow';
import { AssetWithServices } from './asset-with-services';

export const AccountAssetsList: FC<AccountAssetsListProps> = ({
  items,
  canManage,
  onEdit,
  onDelete,
  onReplace,
  onAssignSerial,
  onRequestShipment,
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
        onAssignSerial,
        onRequestShipment,
      })}
    </div>
  );
};

function renderAssetGroups(
  parentAssets: readonly AssetDto[],
  items: readonly AssetDto[],
  handlers: Pick<
    AccountAssetsListProps,
    'canManage' | 'onEdit' | 'onDelete' | 'onReplace' | 'onAssignSerial' | 'onRequestShipment'
  >,
) {
  const renderedKits = new Set<string>();

  return parentAssets.map((asset) => {
    if (asset.equipmentKitId === null) {
      return (
        <AssetWithServices key={asset.id} asset={asset} items={items} handlers={handlers} />
      );
    }

    if (renderedKits.has(asset.equipmentKitId)) return null;
    renderedKits.add(asset.equipmentKitId);
    const members = parentAssets.filter(
      (member) => member.equipmentKitId === asset.equipmentKitId,
    );
    const equipment = members.filter((member) => member.isHardware);
    const services = members.filter((member) => !member.isHardware);
    return (
      <section
        key={asset.equipmentKitId}
        className="flex flex-col gap-2 rounded-lg border border-indigo-500/25 bg-indigo-500/5 p-3"
      >
        <h3 className="text-xs font-bold uppercase tracking-wide text-indigo-300">
          Kit — {asset.equipmentKitName ?? 'Equipamentos'}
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
              Serviços do kit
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