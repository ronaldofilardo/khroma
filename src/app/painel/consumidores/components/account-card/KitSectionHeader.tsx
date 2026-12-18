'use client';

import type { AssetDto } from '@/app/painel/consumidores/dto';

type Props = {
  readonly kitId: string;
  readonly kitName: string;
  readonly canManage: boolean;
  readonly requestableAssets: readonly AssetDto[];
  readonly onRequestKitShipment?: (kitName: string, assets: readonly AssetDto[]) => void;
  readonly onRenameKit?: (kit: { readonly id: string; readonly name: string }) => void;
  readonly onAddToKit?: (kitId: string) => void;
};

export function KitSectionHeader({
  kitId,
  kitName,
  canManage,
  requestableAssets,
  onRequestKitShipment,
  onRenameKit,
  onAddToKit,
}: Props) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--status-info-text)]">
        Kit — {kitName}
      </h3>
      {canManage && (
        <div className="flex flex-wrap items-center gap-1.5">
          {requestableAssets.length > 0 && onRequestKitShipment && (
            <button
              type="button"
              onClick={() => onRequestKitShipment(kitName, requestableAssets)}
              className="rounded border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--status-pending-text)] hover:brightness-105"
            >
              Solicitar equipamentos ({requestableAssets.length})
            </button>
          )}
          {onRenameKit && (
            <button
              type="button"
              onClick={() => onRenameKit({ id: kitId, name: kitName })}
              className="rounded border border-[var(--border-default)] bg-[var(--surface-card)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Renomear
            </button>
          )}
          {onAddToKit && (
            <button
              type="button"
              onClick={() => onAddToKit(kitId)}
              className="rounded border border-[var(--status-info-border)] bg-[var(--status-info-surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--status-info-text)] hover:bg-[var(--status-info-surface)]"
            >
              + Adicionar a este kit
            </button>
          )}
        </div>
      )}
    </div>
  );
}
