import type { AssetDto, OpenAssetRequestDto } from '@/app/painel/consumidores/dto';

export type ProductAssetGroup = {
  readonly groupKey: string;
  readonly productId: string | null;
  readonly label: string;
  readonly totalCount: number;
  readonly withSerialCount: number;
  readonly withoutSerialCount: number;
  readonly openRequestAssetCount: number;
  readonly openRequests: readonly OpenAssetRequestDto[];
  readonly entries: readonly AssetDto[];
};

function stripUnitSuffix(label: string): string {
  return label.replace(/\s+#\d+$/, '').trim();
}

function collectGroupOpenRequests(entries: readonly AssetDto[]): {
  readonly openRequestAssetCount: number;
  readonly openRequests: readonly OpenAssetRequestDto[];
} {
  const byId = new Map<string, OpenAssetRequestDto>();
  let openRequestAssetCount = 0;

  for (const entry of entries) {
    if (!entry.openRequest) continue;
    openRequestAssetCount += 1;
    if (!byId.has(entry.openRequest.id)) byId.set(entry.openRequest.id, entry.openRequest);
  }
  return { openRequestAssetCount, openRequests: Array.from(byId.values()) };
}

export function groupAssetsByProduct(assets: readonly AssetDto[]): ProductAssetGroup[] {
  const grouped = new Map<string, AssetDto[]>();

  for (const asset of assets) {
    const key = asset.productId ? `prod:${asset.productId}` : `id:${asset.id}`;
    const bucket = grouped.get(key) ?? [];
    bucket.push(asset);
    grouped.set(key, bucket);
  }

  return Array.from(grouped.entries()).map(([groupKey, entries]) => {
    const first = entries[0];
    const withSerialCount = entries.filter((entry) => Boolean(entry.serialNumber?.trim())).length;
    const { openRequestAssetCount, openRequests } = collectGroupOpenRequests(entries);
    return {
      groupKey,
      productId: first?.productId ?? null,
      label: stripUnitSuffix(first?.productLabel || first?.description || 'Ativo'),
      totalCount: entries.length,
      withSerialCount,
      withoutSerialCount: entries.length - withSerialCount,
      openRequestAssetCount,
      openRequests,
      entries,
    };
  });
}
