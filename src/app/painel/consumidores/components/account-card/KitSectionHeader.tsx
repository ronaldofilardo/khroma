'use client';

import type { AssetDto } from '@/app/painel/consumidores/dto';
import { useAccountLocation } from '../location/AccountLocationContext';
import { Heading } from '@/design-system/typography/heading';

type Props = {
  readonly kitId: string;
  readonly kitName: string;
  readonly canManage: boolean;
  readonly requestableAssets: readonly AssetDto[];
  readonly hardwareAssetIds?: readonly string[];
  readonly hasPendingLocation?: boolean;
  readonly onRequestKitShipment?: (kitName: string, assets: readonly AssetDto[]) => void;
  readonly onRenameKit?: (kit: { readonly id: string; readonly name: string }) => void;
  readonly onAddToKit?: (kitId: string) => void;
};

export function KitSectionHeader({
  kitId,
  kitName,
  canManage,
  requestableAssets,
  hardwareAssetIds = [],
  hasPendingLocation = true,
  onRequestKitShipment,
  onRenameKit,
  onAddToKit,
}: Props) {
  const locationCtx = useAccountLocation();
  const showCheckin = Boolean(locationCtx?.canCheckin && hardwareAssetIds.length > 0);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Heading as="h3" variant="card">
        Kit — {kitName}
      </Heading>
      <div className="flex flex-wrap items-center gap-1.5">
        {showCheckin && locationCtx && (
          <button
            type="button"
            onClick={() => locationCtx.openCheckin({ assetIds: hardwareAssetIds, kind: hasPendingLocation ? 'REGISTER' : 'VALIDATE' })}
            className="rounded border border-[var(--status-info-border)] bg-[var(--status-info-surface)] px-2.5 py-0.5 text-xs font-semibold text-[var(--status-info-text)] transition-opacity hover:opacity-85"
          >
            {hasPendingLocation ? 'Check-in GPS do kit' : 'Validar GPS do kit'}
          </button>
        )}
        {canManage && requestableAssets.length > 0 && onRequestKitShipment && (
          <button
            type="button"
            onClick={() => onRequestKitShipment(kitName, requestableAssets)}
            className="rounded border border-[var(--accent-brand)] bg-[var(--accent-brand)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent-brand-contrast)] transition-colors hover:bg-[var(--accent-brand-hover)]"
          >
            Solicitar equipamentos ({requestableAssets.length})
          </button>
        )}
        {canManage && onRenameKit && (
          <button
            type="button"
            onClick={() => onRenameKit({ id: kitId, name: kitName })}
            className="rounded border border-[var(--border-default)] bg-[var(--surface-card)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
          >
            Renomear
          </button>
        )}
        {canManage && onAddToKit && (
          <button
            type="button"
            onClick={() => onAddToKit(kitId)}
            className="rounded border border-[var(--border-default)] bg-[var(--surface-card)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
          >
            + Adicionar a este kit
          </button>
        )}
      </div>
    </div>
  );
}
