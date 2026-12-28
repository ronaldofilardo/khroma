'use client';

import type { FC } from 'react';
import type { AssetDto } from '@/app/painel/consumidores/dto';
import { groupAssetsByProduct } from '@/app/painel/consumidores/group-assets-by-product';
import type { AccountAssetsListProps } from '@/app/painel/consumidores/types/account-card-props';
import { Text } from '@/design-system/typography/text';
import { AccountOpenRequestsBanner } from './AccountOpenRequestsBanner';
import { isAwaitingHardwareSerial } from './asset-action-state';
import { AssetRow } from './AssetRow';
import { KitSectionHeader } from './KitSectionHeader';
import { ProductAssetGroupRow } from './ProductAssetGroupRow';
import { Heading } from '@/design-system/typography/heading';

type AssetHandlers = Pick<
  AccountAssetsListProps,
  'canManage' | 'serviceEligibleProductIds' | 'onEdit' | 'onDelete' | 'onReplace' | 'onAssignSerial' | 'onRequestShipment' | 'onAddServiceForHardware'
>;

export const AccountAssetsList: FC<AccountAssetsListProps> = ({
  items, canManage, serviceEligibleProductIds, onEdit, onDelete, onReplace, onAssignSerial,
  onRequestShipment, onAddToKit, onRenameKit, onRequestKitShipment, onAddServiceForHardware,
}) => {
  const parentAssets = items.filter((asset: AssetDto) => asset.parentItemId === null);
  if (parentAssets.length === 0) return <Text tone="muted">Nenhum ativo vinculado ainda.</Text>;

  const activeItems = items.filter((asset) => asset.replacedByItemId === null);
  const equipmentCount = activeItems.filter((asset) => asset.isHardware).length;
  const serviceCount = activeItems.filter((asset) => !asset.isHardware && !asset.isSystemManaged).length;

  const handlers: AssetHandlers = {
    canManage, serviceEligibleProductIds, onEdit, onDelete, onReplace, onAssignSerial, onRequestShipment, onAddServiceForHardware,
  };
  const standaloneGroups = groupAssetsByProduct(parentAssets.filter((asset) => asset.equipmentKitId === null));
  const kitIds = [
    ...new Set(parentAssets.map((asset) => asset.equipmentKitId).filter((id): id is string => Boolean(id))),
  ];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Text tone="muted" className="text-xs font-medium">
          Ativos vinculados — {equipmentCount} equipamento(s), {serviceCount} serviço(s)
        </Text>
      </div>
      <AccountOpenRequestsBanner assets={items} canManage={canManage} />
      {standaloneGroups.map((group) => (
        <ProductAssetGroupRow key={group.groupKey} group={group} allAssets={items} handlers={handlers} />
      ))}
      {kitIds.map((kitId) => {
        const members = parentAssets.filter((member) => member.equipmentKitId === kitId);
        const equipmentGroups = groupAssetsByProduct(members.filter((member) => member.isHardware));
        const services = members.filter((member) => !member.isHardware);
        const kitName = members[0]?.equipmentKitName ?? 'Equipamentos';
        const requestableAssets = members.filter((asset) => isAwaitingHardwareSerial(asset, canManage) && !asset.openRequest);
        const kitHardwares = members.filter((asset) => asset.isHardware && asset.replacedByItemId === null);
        const kitHardwareIds = kitHardwares.map((asset) => asset.id);
        const kitHasPendingLocation = kitHardwares.some((asset) => !(asset.locationSummary && (asset.locationSummary.locationName || asset.locationSummary.latitude !== null)));

        return (
          <section key={kitId} className="flex flex-col gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--surface-card)] p-3.5">
            <KitSectionHeader
              kitId={kitId}
              kitName={kitName}
              canManage={canManage}
              requestableAssets={requestableAssets}
              hardwareAssetIds={kitHardwareIds}
              hasPendingLocation={kitHasPendingLocation}
              onRequestKitShipment={onRequestKitShipment}
              onRenameKit={onRenameKit}
              onAddToKit={onAddToKit}
            />
            {equipmentGroups.map((group) => (
              <ProductAssetGroupRow key={group.groupKey} group={group} allAssets={items} handlers={handlers} />
            ))}
            {services.length > 0 && (
              <div className="flex flex-col gap-1.5 border-t border-[var(--border-subtle)] pt-2">
                <Heading as="h4" variant="eyebrow" className="font-medium text-[var(--text-secondary)]">
                  Serviços compartilhados do kit ({services.length})
                </Heading>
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
