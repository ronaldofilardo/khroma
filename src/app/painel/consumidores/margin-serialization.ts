import { isNonBillableThirdPartyHardware } from '@/modules/contracts/domain/third-party-hardware';
import type { AccountDto, AssetDto } from './dto';
import type {
  AccountCommercialTermsDto,
  AccountMarginOverviewDto,
  AssetMarginDto,
  RawActiveMargin,
  RawMarginDefault,
} from './margin-dto';

function toMarginMap(rawMargins: readonly RawActiveMargin[]): Map<string, AssetMarginDto> {
  const map = new Map<string, AssetMarginDto>();
  for (const margin of rawMargins) {
    map.set(margin.productId, {
      marginPercent: Number(margin.marginPercent.toString()),
      marginAmount: Number(margin.marginAmount.toString()),
      finalClientAmount: Number(margin.finalClientAmount.toString()),
    });
  }
  return map;
}

function resolveAssetMargin(asset: AssetDto, marginMap: Map<string, AssetMarginDto>): AssetMarginDto | null {
  if (asset.isSystemManaged || asset.productId === null) return null;
  return marginMap.get(asset.productId) ?? null;
}

function isBillableMarginAsset(asset: AssetDto): boolean {
  return (
    asset.status === 'LIGADO' &&
    asset.productActive &&
    asset.parentIsActive &&
    !isNonBillableThirdPartyHardware(asset) &&
    asset.currentPrice !== null
  );
}

function buildCommercialTerms(rawDefault?: RawMarginDefault | null): AccountCommercialTermsDto {
  if (!rawDefault) {
    return { isLocked: false, marginPercent: 0, includeProductsInMargin: false, lockedAt: null };
  }
  return {
    isLocked: true,
    marginPercent: Number(rawDefault.marginPercent.toString()),
    includeProductsInMargin: rawDefault.includeProductsInMargin,
    lockedAt: rawDefault.lockedAt.toISOString(),
  };
}

/** Anexa margem ativa por produto, panorama do cliente e termos travados. */
export function applyAccountMargins(
  account: AccountDto,
  rawMargins: readonly RawActiveMargin[],
  rawMarginDefault?: RawMarginDefault | null,
): AccountDto {
  const marginMap = toMarginMap(rawMargins);
  const items = account.items.map((asset) => ({
    ...asset,
    activeMargin: resolveAssetMargin(asset, marginMap),
  }));

  let totalMarginAmount = 0;
  let hasActiveMargin = false;
  for (const asset of items) {
    if (asset.activeMargin && isBillableMarginAsset(asset) && asset.currentPrice !== null) {
      hasActiveMargin = true;
      totalMarginAmount += asset.activeMargin.finalClientAmount - asset.currentPrice;
    }
  }

  const roundedMargin = Number(totalMarginAmount.toFixed(2));
  const marginOverview: AccountMarginOverviewDto = {
    hasActiveMargin,
    totalMarginAmount: roundedMargin,
    clientMonthlyTotal: Number((account.contractedTotal + roundedMargin).toFixed(2)),
  };

  return {
    ...account,
    items,
    marginOverview,
    commercialTerms: buildCommercialTerms(rawMarginDefault),
  };
}
