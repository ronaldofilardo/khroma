'use client';

import { useState } from 'react';
import type { IntegratorAssetDto } from '@/modules/hierarchy/server/manager-assets-service';
import { InventoryTableRow } from './inventory-table-row';

export type ConsumerGroupData = {
  readonly consumerAccountId: string;
  readonly consumerAccountName: string;
  readonly consumerAccountKind: string;
  readonly assets: readonly IntegratorAssetDto[];
};

export function ConsumerAssetGroup({
  group,
}: {
  readonly group: ConsumerGroupData;
}) {
  const [isExpanded, setIsExpanded] = useState(true);

  const activeEquipmentCount = group.assets.filter(
    (asset) => asset.status === 'LIGADO',
  ).length;

  let totalServicesCount = 0;
  for (const asset of group.assets) {
    totalServicesCount += asset.childServices.length;
  }

  return (
    <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--surface-card)] overflow-hidden transition-colors">
      <div
        role="button"
        tabIndex={0}
        onClick={() => setIsExpanded((prev) => !prev)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            setIsExpanded((prev) => !prev);
          }
        }}
        className="flex flex-wrap items-center justify-between gap-3 bg-[var(--surface-subtle)] p-3 cursor-pointer hover:bg-[var(--surface-inset)] transition-colors select-none"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold text-sm text-[var(--color-text-primary)]">
            🏢 {group.consumerAccountName}
          </span>
          <span className="rounded border border-[var(--color-border-default)] bg-[var(--surface-inset)] px-2 py-0.5 text-[10px] font-semibold uppercase text-[var(--color-text-secondary)]">
            {group.consumerAccountKind}
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="text-[var(--color-text-secondary)]">
            <strong>{group.assets.length}</strong> equipamento(s) ({activeEquipmentCount} ativos) •{' '}
            <strong>{totalServicesCount}</strong> serviço(s)
          </span>
          <span className="text-[var(--color-text-muted)] text-[11px]">
            {isExpanded ? '▲ Recolher' : '▼ Expandir'}
          </span>
        </div>
      </div>

      {isExpanded && (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--surface-card)] text-[10px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                <th className="p-3">Equipamento (Hardware)</th>
                <th className="p-3">Localização (GPS)</th>
                <th className="p-3 text-right">Status / Vigência</th>
                <th className="p-3">Serviços Vinculados</th>
              </tr>
            </thead>
            <tbody>
              {group.assets.map((asset) => (
                <InventoryTableRow key={asset.id} asset={asset} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
