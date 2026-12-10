'use client';

import type { FC } from 'react';
import type { AssetDto } from '@/app/painel/consumidores/dto';
import { groupAssetsByProduct } from '@/app/painel/consumidores/group-assets-by-product';
import type { AccountAssetsListProps } from '@/app/painel/consumidores/types/account-card-props';
import { Text } from '@/design-system/typography/text';
import { AccountOpenRequestsBanner } from './AccountOpenRequestsBanner';
import { AssetRow } from './AssetRow';
import { ProductAssetGroupRow } from './ProductAssetGroupRow';

type AssetHandlers = Pick<
  AccountAssetsListProps,
  'canManage' | 'onEdit' | 'onDelete' | 'onReplace' | 'onAssignSerial' | 'onRequestShipment'
>;

export const AccountAssetsList: FC<AccountAssetsListProps> = ({
  items, canManage, onEdit, onDelete, onReplace, onAssignSerial, onRequestShipment,
}) => {
  const parentAssets = items.filter((asset: AssetDto) => asset.parentItemId === null);
  if (parentAssets.length === 0) return <Text tone="muted">Nenhum ativo vinculado ainda.</Text>;

  const handlers: AssetHandlers = { canManage, onEdit, onDelete, onReplace, onAssignSerial, onRequestShipment };
  const standaloneGroups = groupAssetsByProduct(parentAssets.filter((asset) => asset.equipmentKitId === null));
  const kitIds = [
    ...new Set(parentAssets.map((asset) => asset.equipmentKitId).filter((id): id is string => Boolean(id))),
  ];

  return (
    <div className="flex flex-col gap-2">
      <Text tone="muted" className="text-xs font-semibold uppercase tracking-wider">
        Ativos vinculados ({items.length})
      </Text>
      <AccountOpenRequestsBanner assets={items} canManage={canManage} />
      {standaloneGroups.map((group) => (
        <ProductAssetGroupRow key={group.groupKey} group={group} allAssets={items} handlers={handlers} />
      ))}
      {kitIds.map((kitId) => {
        const members = parentAssets.filter((member) => member.equipmentKitId === kitId);
        const equipmentGroups = groupAssetsByProduct(members.filter((member) => member.isHardware));
        const services = members.filter((member) => !member.isHardware);
        const kitName = members[0]?.equipmentKitName ?? 'Equipamentos';
        const kitOpenCount = members.filter((member) => Boolean(member.openRequest)).length;

        return (
          <section key={kitId} className="flex flex-col gap-2 rounded-lg border border-indigo-500/25 bg-indigo-500/5 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wide text-indigo-300">Kit — {kitName}</h3>
              {kitOpenCount > 0 && (
                <span className="rounded border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                  📦 {kitOpenCount} remessa(s) solicitada(s)
                </span>
              )}
            </div>
            {equipmentGroups.map((group) => (
              <ProductAssetGroupRow key={group.groupKey} group={group} allAssets={items} handlers={handlers} />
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
      })}
    </div>
  );
};
