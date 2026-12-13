'use client';

import type { AssetDto } from '@/app/painel/consumidores/dto';
import type { AccountAssetsListProps } from '@/app/painel/consumidores/types/account-card-props';
import { AssetRow } from './AssetRow';

type AssetHandlers = Pick<
  AccountAssetsListProps,
  'canManage' | 'onEdit' | 'onDelete' | 'onReplace' | 'onAssignSerial' | 'onRequestShipment'
>;

/** Ativo pai com seus serviços filhos aninhados (indentações laterais). */
export function AssetWithServices({
  asset,
  items,
  handlers,
  hideProductLabel = false,
}: {
  readonly asset: AssetDto;
  readonly items: readonly AssetDto[];
  readonly handlers: AssetHandlers;
  readonly hideProductLabel?: boolean;
}) {
  const childServices = items.filter((service) => service.parentItemId === asset.id);
  return (
    <div className="flex flex-col gap-1.5">
      <AssetRow
        asset={asset}
        childCount={childServices.length}
        canManage={handlers.canManage}
        hideProductLabel={hideProductLabel}
        onEdit={handlers.onEdit}
        onDelete={handlers.onDelete}
        onReplace={handlers.onReplace}
        onAssignSerial={handlers.onAssignSerial}
        onRequestShipment={handlers.onRequestShipment}
      />
      {childServices.length > 0 && (
        <div className="ml-5 flex flex-col gap-1.5 border-l-2 border-[var(--status-info-border)] pl-3 pt-0.5">
          {childServices.map((child) => (
            <AssetRow
              key={child.id}
              asset={child}
              canManage={handlers.canManage}
              isChild
              onEdit={handlers.onEdit}
              onDelete={handlers.onDelete}
              onReplace={handlers.onReplace}
              onAssignSerial={handlers.onAssignSerial}
              onRequestShipment={handlers.onRequestShipment}
            />
          ))}
        </div>
      )}
    </div>
  );
}
