'use client';

import type { AssetRowProps } from '@/app/painel/consumidores/types/account-card-props';
import { ToggleAssetButton } from '@/app/painel/consumidores/components/toggle-asset-button';
import { formatMoney } from '@/app/painel/consumidores/utils/formatters';

function canShowToggle(asset: AssetRowProps['asset']): boolean {
  if (asset.isSystemManaged || asset.replacedByItemId !== null || !asset.parentIsActive) {
    return false;
  }
  if (asset.status === 'LIGADO') return true;
  if (asset.isHardware && asset.productActive && !asset.serialNumber) return false;
  return asset.productActive && asset.currentPrice !== null;
}

/** Preço vigente, ativação e ações de editar/substituir/remover do ativo. */
export function AssetActions({
  asset,
  canManage,
  onEdit,
  onDelete,
  onReplace,
}: {
  readonly asset: AssetRowProps['asset'];
  readonly canManage: boolean;
  readonly onEdit: () => void;
  readonly onDelete: () => void;
  readonly onReplace?: AssetRowProps['onReplace'];
}) {
  const canEdit = canManage && !asset.isSystemManaged && asset.replacedByItemId === null;
  const priceLabel =
    asset.currentPrice !== null ? `${formatMoney(asset.currentPrice)}/mês` : 'sem preço vigente';

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 font-mono text-xs font-bold text-[var(--text-secondary)]">
        {priceLabel}
      </span>
      {canShowToggle(asset) && <ToggleAssetButton asset={asset} />}
      {canEdit && (
        <div className="flex items-center gap-1 border-l border-[var(--border-default)] pl-2">
          {asset.equipmentComboId !== null && asset.isHardware && (
            <button
              type="button"
              onClick={() => onReplace?.(asset)}
              aria-label={`Substituir ${asset.description}`}
              className="rounded border border-amber-500/30 px-2 py-1 text-xs text-amber-300 hover:bg-amber-500/10"
            >
              Substituir
            </button>
          )}
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Editar ${asset.description}`}
            className="rounded border border-[var(--border-default)] bg-[var(--surface-card)] px-2 py-1 text-xs hover:bg-[var(--surface-inset)]"
          >
            Editar
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label={`Remover ${asset.description}`}
            className="rounded border border-rose-500/30 px-2 py-1 text-xs text-rose-400 hover:bg-rose-500/10"
          >
            Remover
          </button>
        </div>
      )}
    </div>
  );
}
