'use client';

import type { InventoryGroup } from '@/modules/equipment/domain/inventory-grouping-rules';
import type { InventorySortColumn } from '@/modules/equipment/domain/inventory-sort-rules';
import { SortableTableHeader } from '@/app/painel/components/SortableTableHeader';
import { CentralInventoryRow } from './CentralInventoryRow';
import type { EnrichedInventoryEntry } from './useInventoryTableState';

export function InventoryGroupedView({
  groups,
  sortColumn,
  sortDirection,
  onSort,
}: {
  readonly groups: readonly InventoryGroup<EnrichedInventoryEntry>[];
  readonly sortColumn: InventorySortColumn;
  readonly sortDirection: 'asc' | 'desc';
  readonly onSort: (column: InventorySortColumn) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      {groups.map((group) => (
        <details key={group.key} open className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)]/40">
          <summary className="flex cursor-pointer items-center justify-between px-4 py-2.5 text-xs font-bold text-[var(--color-text-primary)] select-none">
            <span>{group.title}</span>
            <span className="rounded-full bg-[var(--status-info-surface)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--status-info-text)]">
              {group.subtitle}
            </span>
          </summary>
          <div className="overflow-x-auto border-t border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-4">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
                <tr>
                  <SortableTableHeader label="S/N & Produto" column="serialNumber" activeColumn={sortColumn} direction={sortDirection} onSort={onSort} />
                  <SortableTableHeader label="Status de Custódia" column="status" activeColumn={sortColumn} direction={sortDirection} onSort={onSort} />
                  <SortableTableHeader label="Custódia Atual" column="distributor" activeColumn={sortColumn} direction={sortDirection} onSort={onSort} />
                  <th className="py-2 font-medium">ID do Pedido</th>
                  <th className="py-2 font-medium text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border-subtle)]">
                {group.entries.map((entry) => (
                  <CentralInventoryRow
                    key={entry.id}
                    record={entry}
                    activeRequestCode={entry.activeRequestCode}
                    originRequestCode={entry.originRequestCode}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </details>
      ))}
    </div>
  );
}
