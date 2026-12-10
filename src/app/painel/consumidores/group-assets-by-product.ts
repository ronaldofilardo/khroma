import type { AssetDto } from '@/app/painel/consumidores/dto';

export type ProductAssetGroup = {
  readonly groupKey: string;
  readonly productId: string | null;
  readonly label: string;
  readonly totalCount: number;
  readonly withSerialCount: number;
  readonly withoutSerialCount: number;
  readonly entries: readonly AssetDto[];
};

function stripUnitSuffix(label: string): string {
  return label.replace(/\s+#\d+$/, '').trim();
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
    return {
      groupKey,
      productId: first?.productId ?? null,
      label: stripUnitSuffix(first?.productLabel || first?.description || 'Ativo'),
      totalCount: entries.length,
      withSerialCount,
      withoutSerialCount: entries.length - withSerialCount,
      entries,
    };
  });
}
