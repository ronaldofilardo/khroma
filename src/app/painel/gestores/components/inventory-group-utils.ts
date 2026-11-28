import type {
  IntegratorAssetDto,
} from '@/modules/hierarchy/server/manager-assets-service';
import type { ConsumerGroupData } from './consumer-asset-group';
import type { InventoryFilters } from './inventory-filter-bar';

export function matchesStatusFilter(
  status: 'LIGADO' | 'DESLIGADO',
  filter: InventoryFilters['status'],
): boolean {
  return filter === 'ALL' || status === filter;
}

export function matchesGpsFilter(
  latitude: number | null,
  longitude: number | null,
  filter: InventoryFilters['gps'],
): boolean {
  if (filter === 'ALL') return true;
  const hasGps = latitude !== null && longitude !== null;
  return filter === 'WITH_GPS' ? hasGps : !hasGps;
}

export function matchesSearchFilter(asset: IntegratorAssetDto, query: string): boolean {
  const trimmed = query.trim().toLowerCase();
  if (trimmed === '') return true;

  const corpus = `${asset.productName} ${asset.productCode} ${asset.serialNumber ?? ''} ${asset.consumerAccountName} ${asset.addressSnapshot ?? ''}`.toLowerCase();
  return corpus.includes(trimmed);
}

export function groupAssetsByConsumer(
  assets: readonly IntegratorAssetDto[],
): ConsumerGroupData[] {
  const groupsMap = new Map<string, {
    consumerAccountId: string;
    consumerAccountName: string;
    consumerAccountKind: string;
    assets: IntegratorAssetDto[];
  }>();

  for (const asset of assets) {
    let group = groupsMap.get(asset.consumerAccountId);
    if (!group) {
      group = {
        consumerAccountId: asset.consumerAccountId,
        consumerAccountName: asset.consumerAccountName,
        consumerAccountKind: asset.consumerAccountKind,
        assets: [],
      };
      groupsMap.set(asset.consumerAccountId, group);
    }
    group.assets.push(asset);
  }

  return Array.from(groupsMap.values());
}
