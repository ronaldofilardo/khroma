import type { AssetDto, ProductOptionDto } from '@/app/painel/consumidores/dto';

/** Mapeia IDs de produtos e serviços para o preço vigente no prazo ativo. */
export function buildTermPriceMap(products: readonly ProductOptionDto[]): Map<string, number | null> {
  const map = new Map<string, number | null>();
  for (const prod of products) {
    map.set(prod.id, prod.currentPrice);
    for (const srv of prod.baseServices ?? []) map.set(srv.id, srv.currentPrice);
    for (const srv of prod.associatedServices) map.set(srv.id, srv.currentPrice);
  }
  return map;
}

/** Resolve o preço de um ativo salvo priorizando o catálogo projetado do prazo escolhido. */
export function resolveSavedAssetPrice(asset: AssetDto, priceMap: ReadonlyMap<string, number | null>): number | null {
  if (asset.productId && priceMap.has(asset.productId)) return priceMap.get(asset.productId) ?? null;
  return asset.currentPrice;
}
