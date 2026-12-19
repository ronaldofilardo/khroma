import type { AssetLocationSummaryDto } from '@/app/painel/consumidores/location-dto';
import type { RawAsset } from '@/app/painel/consumidores/raw-panel-types';

const toNullableNumber = (value: { toString(): string } | number | null | undefined): number | null =>
  value != null ? Number(value) : null;

function resolveCoords(raw: RawAsset) {
  const loc = raw.installationPoint?.location;
  return {
    latitude: toNullableNumber(loc?.latitude ?? raw.latitude),
    longitude: toNullableNumber(loc?.longitude ?? raw.longitude),
    accuracyMeters: loc?.accuracyMeters ?? raw.accuracyMeters ?? null,
  };
}

function resolveNames(pt: RawAsset['installationPoint']) {
  return {
    locationId: pt?.location?.id ?? null,
    locationName: pt?.location?.name ?? null,
    subdivisionName: pt?.subdivision?.name ?? null,
    pointId: pt?.id ?? null,
    pointName: pt?.name ?? null,
    isIndoor: Boolean(pt?.isIndoor),
  };
}

export function toAssetLocationSummary(raw: RawAsset): AssetLocationSummaryDto | null {
  const coords = resolveCoords(raw);
  if (!raw.installationPoint && coords.latitude === null && coords.longitude === null) return null;
  return {
    ...resolveNames(raw.installationPoint),
    ...coords,
    lastValidatedAt: raw.lastLocationValidatedAt ? raw.lastLocationValidatedAt.toISOString() : null,
    proofMethod: raw.locationProofMethod ?? null,
  };
}
