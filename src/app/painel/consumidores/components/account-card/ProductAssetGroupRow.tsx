'use client';

import Link from 'next/link';
import type { AssetDto } from '@/app/painel/consumidores/dto';
import type { ProductAssetGroup } from '@/app/painel/consumidores/group-assets-by-product';
import type { AccountAssetsListProps } from '@/app/painel/consumidores/types/account-card-props';
import { AssetWithServices } from './asset-with-services';
import { buildEquipmentRequestHref, getOpenRequestDisplay } from './open-request-display';

type AssetHandlers = Pick<
  AccountAssetsListProps,
  'canManage' | 'onEdit' | 'onDelete' | 'onReplace' | 'onAssignSerial' | 'onRequestShipment'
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
    ? 'border-amber-500/40 bg-amber-500/5'
    : 'border-[var(--border-subtle)] bg-[var(--surface-base)]/60';

  return (
    <details open={hasOpenRequests} className={`rounded-md border p-2 ${containerTone}`}>
      <summary className="flex flex-wrap items-center justify-between gap-2 cursor-pointer select-none px-1 py-0.5 text-xs">
        <span className="font-semibold text-[var(--text-primary)]">▾ {group.label}</span>
        <span className="flex flex-wrap items-center gap-2 text-[11px]">
          {hasOpenRequests && (
            <span className="rounded border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-300">
              📦 {group.openRequestAssetCount} remessa(s) solicitada(s)
            </span>
          )}
          {group.openRequests.map((req) => {
            const display = getOpenRequestDisplay(req.status);
            return handlers.canManage ? (
              <Link
                key={req.id}
                href={buildEquipmentRequestHref(req.requestCode)}
                onClick={(event) => event.stopPropagation()}
                className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold hover:brightness-110 ${display.badgeClass}`}
              >
                {req.requestCode}
              </Link>
            ) : (
              <span key={req.id} className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold ${display.badgeClass}`}>
                {req.requestCode}
              </span>
            );
          })}
          <span className="rounded bg-indigo-500/15 px-2 py-0.5 font-mono font-bold text-indigo-300">
            {group.totalCount} un.
          </span>
          <span className="text-[var(--text-secondary)]">
            {group.withSerialCount} c/ S/N · {group.withoutSerialCount} s/ S/N
          </span>
        </span>
      </summary>
      <div className="mt-2 flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-2">
        {group.entries.map((entry) => (
          <AssetWithServices key={entry.id} asset={entry} items={allAssets} handlers={handlers} />
        ))}
      </div>
    </details>
  );
}
