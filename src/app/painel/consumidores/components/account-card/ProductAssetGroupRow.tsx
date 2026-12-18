'use client';

import type { AssetDto } from '@/app/painel/consumidores/dto';
import type { ProductAssetGroup } from '@/app/painel/consumidores/group-assets-by-product';
import type { AccountAssetsListProps } from '@/app/painel/consumidores/types/account-card-props';
import { AssetWithServices } from './asset-with-services';

type AssetHandlers = Pick<
  AccountAssetsListProps,
  'canManage' | 'serviceEligibleProductIds' | 'onEdit' | 'onDelete' | 'onReplace' | 'onAssignSerial' | 'onRequestShipment' | 'onAddServiceForHardware'
>;

export function ProductAssetGroupRow({
  group,
  allAssets,
  handlers,
}: {
  readonly group: ProductAssetGroup;
  readonly allAssets: readonly AssetDto[];
  readonly handlers: AssetHandlers;
}) {
  if (group.entries.length === 1 && group.entries[0]) {
    return <AssetWithServices asset={group.entries[0]} items={allAssets} handlers={handlers} />;
  }

  const hasOpenRequests = group.openRequestAssetCount > 0;
  const containerTone = hasOpenRequests
    ? 'border-[var(--status-pending-border)] bg-[var(--status-pending-surface)]'
    : 'border-[var(--border-subtle)] bg-[var(--surface-canvas)]/60';

  return (
    <details open={hasOpenRequests} className={`rounded-md border p-2 ${containerTone}`}>
      <summary className="flex cursor-pointer select-none flex-wrap items-center justify-between gap-2 px-1 py-0.5 text-xs">
        <span className="font-semibold text-[var(--text-primary)]">▾ {group.label}</span>
        <span className="flex flex-wrap items-center gap-2 text-[11px]">
          {hasOpenRequests && (
            <span className="rounded border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] px-2 py-0.5 text-[10px] font-semibold text-[var(--status-pending-text)]">
              {group.openRequestAssetCount} remessa(s)
            </span>
          )}
          <span className="rounded border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2 py-0.5 font-mono font-semibold text-[var(--text-primary)]">
            {group.totalCount} un.
          </span>
          <span className="text-[var(--text-secondary)]">
            {group.withSerialCount} c/ S/N, {group.withoutSerialCount} s/ S/N
          </span>
        </span>
      </summary>
      <div className="mt-2.5 flex flex-col gap-3 border-t border-[var(--border-subtle)] pt-2.5">
        {group.entries.map((entry) => (
          <AssetWithServices
            key={entry.id}
            asset={entry}
            items={allAssets}
            handlers={handlers}
            hideProductLabel
          />
        ))}
      </div>
    </details>
  );
}
