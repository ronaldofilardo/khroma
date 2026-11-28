'use client';

import type { FC } from 'react';
import { useState } from 'react';
import type { AssetRowProps } from '@/app/painel/consumidores/types/account-card';
import { StatusBadge } from './StatusBadge';
import { ToggleAssetButton } from '@/app/painel/consumidores/components/toggle-asset-button';
import { formatMoney } from '@/app/painel/consumidores/utils/formatters';
import { EditAssetModal } from './modals/EditAssetModal';
import { ConfirmDeleteModal } from './modals/ConfirmDeleteModal';

export const AssetRow: FC<AssetRowProps> = ({
  asset,
  childCount = 0,
  canManage = false,
  isChild = false,
  onEdit,
  onDelete,
}) => {
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  return (
    <>
      <div
        className={`rounded border text-sm transition ${
          isChild
            ? 'border-indigo-500/20 bg-indigo-500/5 p-2.5 text-xs'
            : 'border-[var(--border-default)] bg-[var(--surface-inset)] p-3'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {isChild && <span className="font-bold text-indigo-400">↳</span>}
            <StatusBadge status={asset.status} />
            <span className="font-semibold text-[var(--text-primary)]">{asset.description}</span>
            {asset.serialNumber && (
              <span className="rounded bg-indigo-500/15 border border-indigo-500/30 px-1.5 py-0.5 text-xs font-mono font-medium text-indigo-300">
                S/N: {asset.serialNumber}
              </span>
            )}
            <span className="text-xs text-[var(--text-secondary)]">{asset.productLabel}</span>
            {isChild && (
              <span className="rounded bg-indigo-500/15 text-indigo-300 px-1.5 py-0.5 text-[10px] font-semibold">
                Serviço Acoplado
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[var(--text-secondary)] font-mono font-bold mr-1">
              {asset.currentPrice !== null
                ? `${formatMoney(asset.currentPrice)}/mês`
                : 'sem preço vigente'}
            </span>
            <ToggleAssetButton asset={asset} />

            {canManage && (
              <div className="flex items-center gap-1 border-l border-[var(--border-default)] pl-2">
                <button
                  type="button"
                  onClick={() => {
                    onEdit?.(asset);
                    setIsEditOpen(true);
                  }}
                  aria-label={`Editar ${asset.description}`}
                  className="px-2 py-1 text-xs rounded border border-[var(--border-default)] bg-[var(--surface-card)] hover:bg-[var(--surface-inset)]"
                >
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDelete?.(asset, childCount);
                    setIsDeleteOpen(true);
                  }}
                  aria-label={`Remover ${asset.description}`}
                  className="px-2 py-1 text-xs rounded border border-rose-500/30 text-rose-400 hover:bg-rose-500/10"
                >
                  Remover
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {isEditOpen && asset && (
        <EditAssetModal
          asset={asset}
          isOpen={isEditOpen}
          onClose={() => setIsEditOpen(false)}
        />
      )}

      {isDeleteOpen && asset && (
        <ConfirmDeleteModal
          asset={asset}
          childCount={childCount}
          isOpen={isDeleteOpen}
          onClose={() => setIsDeleteOpen(false)}
        />
      )}
    </>
  );
};