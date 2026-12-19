import { isNonBillableThirdPartyHardware } from '@/modules/contracts/domain/third-party-hardware';
import type { AccountDto, AssetDto } from './dto';
import { hasAccountUiCommitment } from './margin-commitment-check';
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

function isContractedMarginAsset(asset: AssetDto, replacedIds: Set<string>): boolean {
  return (
    asset.replacedByItemId === null &&
    asset.productActive &&
    !isNonBillableThirdPartyHardware(asset) &&
    asset.currentPrice !== null &&
    (!asset.parentItemId || !replacedIds.has(asset.parentItemId))
  );
}

function buildCommercialTerms(
  rawDefault: RawMarginDefault | null | undefined,
  contractTermMonths: AccountDto['contractTermMonths'],
  dueDayLockedAt: Date | null | undefined,
  hasCommitment: boolean,
): AccountCommercialTermsDto {
  const effectiveLockedAt = rawDefault?.lockedAt ?? dueDayLockedAt ?? null;
  if (!rawDefault) {
    return {
      isLocked: Boolean(dueDayLockedAt) || hasCommitment,
      marginPercent: 0,
      includeProductsInMargin: true,
      contractTermMonths: contractTermMonths ?? 24,
      lockedAt: dueDayLockedAt ? dueDayLockedAt.toISOString() : null,
      hasSavedTerms: false,
    };
  }
  return {
    isLocked: Boolean(effectiveLockedAt) || hasCommitment,
    marginPercent: Number(rawDefault.marginPercent.toString()),
    includeProductsInMargin: rawDefault.includeProductsInMargin,
    contractTermMonths: contractTermMonths ?? 24,
    lockedAt: effectiveLockedAt ? effectiveLockedAt.toISOString() : null,
    hasSavedTerms: true,
  };
}

/** Anexa margem ativa por produto, panorama do cliente e termos comerciais. */
export function applyAccountMargins(
  account: AccountDto,
  rawMargins: readonly RawActiveMargin[],
  rawMarginDefault?: RawMarginDefault | null,
  dueDayLockedAt?: Date | null,
): AccountDto {
  const marginMap = toMarginMap(rawMargins);
  const items = account.items.map((asset) => ({
    ...asset,
    activeMargin: resolveAssetMargin(asset, marginMap),
  }));

  const replacedIds = new Set(
    items.filter((asset) => asset.replacedByItemId !== null).map((asset) => asset.id),
  );
  let totalMarginAmount = 0;
  let hasActiveMargin = false;
  for (const asset of items) {
    if (asset.activeMargin && isContractedMarginAsset(asset, replacedIds) && asset.currentPrice !== null) {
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

  const hasCommitment = hasAccountUiCommitment(account);
  return {
    ...account,
    items,
    marginOverview,
    commercialTerms: buildCommercialTerms(rawMarginDefault, account.contractTermMonths, dueDayLockedAt, hasCommitment),
  };
}
