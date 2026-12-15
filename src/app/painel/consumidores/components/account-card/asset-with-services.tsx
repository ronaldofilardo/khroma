'use client';

import type { AssetDto } from '@/app/painel/consumidores/dto';
import type { AccountAssetsListProps } from '@/app/painel/consumidores/types/account-card-props';
import { AssetRow } from './AssetRow';

type AssetHandlers = Pick<
  AccountAssetsListProps,
  'canManage' | 'serviceEligibleProductIds' | 'onEdit' | 'onDelete' | 'onReplace' | 'onAssignSerial' | 'onRequestShipment' | 'onAddServiceForHardware'
>;

function canHardwareReceiveServices(asset: AssetDto, eligibleIds?: ReadonlySet<string>): boolean {
  if (!asset.isHardware || asset.replacedByItemId !== null) return false;
  if (asset.isThirdPartyHardware || !asset.hasComodato) return true;
  return asset.productId !== null && Boolean(eligibleIds?.has(asset.productId));
}

/** Cartão de unidade de equipamento com seus serviços vinculados (relação explícita 1 → N). */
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
  const canAddService =
    handlers.canManage &&
    Boolean(handlers.onAddServiceForHardware) &&
    canHardwareReceiveServices(asset, handlers.serviceEligibleProductIds);
  const hasKitSharedService =
    asset.equipmentKitId !== null &&
    items.some((entry) => entry.equipmentKitId === asset.equipmentKitId && !entry.isHardware);
  const showEmptyServiceNotice = canAddService && childServices.length === 0 && !hasKitSharedService;

  if (!asset.isHardware) {
    return (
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
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-[var(--border-default)] bg-[var(--surface-card)]">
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
        onAddService={canAddService ? () => handlers.onAddServiceForHardware?.(asset.id) : undefined}
      />
      {(childServices.length > 0 || showEmptyServiceNotice) && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-2">
          {childServices.length > 0 ? (
            <div className="flex flex-col gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Serviços neste equipamento ({childServices.length})
              </span>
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
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--status-pending-text)]">
              <span>Nenhum serviço vinculado — adicione ao menos 1 serviço para solicitar o 1º boleto.</span>
              <button
                type="button"
                onClick={() => handlers.onAddServiceForHardware?.(asset.id)}
                className="rounded bg-[var(--accent-brand)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)]"
              >
                + Adicionar Serviço
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
