'use client';

import { useState, useMemo } from 'react';
import type { IntegratorAssetsSummaryDto } from '@/modules/hierarchy/server/manager-assets-service';
import { InventoryHeader } from './inventory-header';
import { InventoryFilterBar, type InventoryFilters } from './inventory-filter-bar';
import { InventoryTable } from './inventory-table';
import {
  matchesStatusFilter,
  matchesGpsFilter,
  matchesSearchFilter,
  groupAssetsByConsumer,
} from './inventory-group-utils';

export function InventoryContainer({
  summary,
}: {
  readonly summary: IntegratorAssetsSummaryDto;
}) {
  const [filters, setFilters] = useState<InventoryFilters>({
    search: '',
    status: 'ALL',
    gps: 'ALL',
  });

  const filteredAssets = useMemo(() => {
    return summary.assets.filter((asset) => {
      const statusOk = matchesStatusFilter(asset.status, filters.status);
      const gpsOk = matchesGpsFilter(asset.latitude, asset.longitude, filters.gps);
      const searchOk = matchesSearchFilter(asset, filters.search);
      return statusOk && gpsOk && searchOk;
    });
  }, [summary.assets, filters]);

  const groupedConsumers = useMemo(() => {
    return groupAssetsByConsumer(filteredAssets);
  }, [filteredAssets]);

  return (
    <div className="flex flex-col gap-6">
      <InventoryHeader summary={summary} />

      <div className="flex flex-col gap-3">
        <InventoryFilterBar filters={filters} onChange={setFilters} />

        <div className="text-xs text-[var(--color-text-secondary)]">
          Exibindo <strong>{filteredAssets.length}</strong> equipamentos em{' '}
          <strong>{groupedConsumers.length}</strong> consumidor(es) atendido(s)
        </div>

        <InventoryTable groups={groupedConsumers} />
      </div>
    </div>
  );
}
