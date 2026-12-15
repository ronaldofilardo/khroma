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
  'canManage' | 'serviceEligibleProductIds' | 'onEdit' | 'onDelete' | 'onReplace' | 'onAssignSerial' | 'onRequestShipment' | 'onAddServiceForHardware'
>;

export const AccountAssetsList: FC<AccountAssetsListProps> = ({
  items, canManage, serviceEligibleProductIds, onEdit, onDelete, onReplace, onAssignSerial, onRequestShipment, onAddToKit, onAddServiceForHardware,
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
        <Text tone="muted" className="text-xs font-semibold uppercase tracking-wider">
          Ativos vinculados — {equipmentCount} equipamento(s) · {serviceCount} serviço(s)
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

        return (
          <section key={kitId} className="flex flex-col gap-2 rounded-lg border border-[var(--status-info-border)] bg-[var(--status-info-surface)] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--status-info-text)]">Kit — {kitName}</h3>
              {canManage && onAddToKit && (
                <button
                  type="button"
                  onClick={() => onAddToKit(kitId)}
                  className="rounded border border-[var(--status-info-border)] bg-[var(--status-info-surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--status-info-text)] hover:bg-[var(--status-info-surface)]"
                >
                  + Adicionar a este kit
                </button>
              )}
            </div>
            {equipmentGroups.map((group) => (
              <ProductAssetGroupRow key={group.groupKey} group={group} allAssets={items} handlers={handlers} />
            ))}
            {services.length > 0 && (
              <div className="flex flex-col gap-1.5 border-t border-[var(--status-info-border)] pt-2">
                <h4 className="text-[10px] font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                  Serviços compartilhados do kit ({services.length})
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
