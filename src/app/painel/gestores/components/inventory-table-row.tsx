'use client';

import type { IntegratorAssetDto } from '@/modules/hierarchy/server/integrator-assets-dto';
import { AssetStatusBadge } from '@/app/painel/components/asset-status-badge';
import { AssetGpsBadge } from '@/app/painel/components/asset-gps-badge';

export function InventoryTableRow({
  asset,
}: {
  readonly asset: IntegratorAssetDto;
}) {
  return (
    <tr className="border-b border-[var(--color-border-subtle)] hover:bg-[var(--surface-subtle)]/40 transition-colors">
      <td className="p-3 align-top">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-bold text-[var(--color-text-primary)] text-xs">
              {asset.productName}
            </span>
            <span className="rounded border border-[var(--border-default)] bg-[var(--surface-inset)] px-1.5 py-0.2 font-mono text-[10px] text-[var(--color-text-secondary)]">
              {asset.productCode}
            </span>
          </div>

          {asset.serialNumber ? (
            <div className="text-[11px] text-[var(--color-text-secondary)]">
              S/N:{' '}
              <span className="font-mono font-semibold text-[var(--status-pending-text)]">
                {asset.serialNumber}
              </span>
            </div>
          ) : (
            <span className="text-[10px] text-[var(--color-text-muted)] italic">Sem serial</span>
          )}
        </div>
      </td>

      <td className="p-3 align-top">
        <AssetGpsBadge
          latitude={asset.latitude}
          longitude={asset.longitude}
          accuracyMeters={asset.accuracyMeters}
          addressSnapshot={asset.addressSnapshot}
          installedAt={asset.installedAt}
        />
      </td>

      <td className="p-3 align-top text-right">
        <AssetStatusBadge
          status={asset.status}
          enabledAt={asset.enabledAt}
          disabledAt={asset.disabledAt}
        />
      </td>

      <td className="p-3 align-top">
        {asset.childServices.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {asset.childServices.map((serviceEntry) => (
              <span
                key={serviceEntry.id}
                className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium border ${
                  serviceEntry.status === 'LIGADO'
                    ? 'border-[var(--status-active-border)] bg-[var(--status-active-surface)] text-[var(--status-active-text)]'
                    : 'border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                <span>{serviceEntry.productName}</span>
                <span className="text-[11px] opacity-75 font-mono">({serviceEntry.status})</span>
              </span>
            ))}
          </div>
        ) : (
          <span className="text-[11px] text-[var(--color-text-muted)]">—</span>
        )}
      </td>
    </tr>
  );
}
