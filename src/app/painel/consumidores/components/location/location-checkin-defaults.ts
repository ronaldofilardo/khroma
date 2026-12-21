import type { AssetDto } from '@/app/painel/consumidores/dto';
import type { InstallationLocationDto, LocationPointOptionDto } from '@/app/painel/consumidores/location-dto';

type CoordsInput = { readonly latitude: number; readonly longitude: number; readonly accuracyMeters: number };

const normalizeText = (value?: string | null): string => value?.trim().toLowerCase() ?? '';

export const hasAssetGps = (asset: AssetDto, savedMap: Readonly<Record<string, boolean>> = {}): boolean =>
  Boolean(savedMap[asset.id] || (asset.locationSummary && (asset.locationSummary.locationName || asset.locationSummary.latitude !== null)));

export function buildSimulatedDevReading() {
  return { latitude: -23.55052, longitude: -46.63331, accuracyMeters: 10, capturedAt: new Date().toISOString() };
}

export function matchExistingLocation(locations: readonly InstallationLocationDto[], locationName: string): InstallationLocationDto | null {
  const target = normalizeText(locationName);
  return target ? (locations.find((loc) => normalizeText(loc.name) === target) ?? null) : null;
}

export function matchExistingPoint(location: InstallationLocationDto | null, pointName: string): LocationPointOptionDto | null {
  const target = normalizeText(pointName);
  return location && target ? (location.points.find((pt) => normalizeText(pt.name) === target) ?? null) : null;
}

export function deriveDefaultLocationName(
  hardwareAssets: readonly AssetDto[], selectedIds: readonly string[], locations: readonly InstallationLocationDto[], accountName?: string,
): string {
  const chosenAssets = selectedIds.length > 0 ? hardwareAssets.filter((asset) => selectedIds.includes(asset.id)) : hardwareAssets;
  const savedLocation = chosenAssets.find((asset) => asset.locationSummary?.locationName?.trim())?.locationSummary?.locationName;
  if (savedLocation) return savedLocation.trim();
  if (locations[0]?.name?.trim()) return locations[0].name.trim();
  const descriptions = [...new Set(chosenAssets.map((asset) => asset.description.trim()).filter(Boolean))];
  if (descriptions.length === 1 && descriptions[0]) return descriptions[0];
  return accountName?.trim() || descriptions[0] || '';
}

export function listSuggestedLocationNames(hardwareAssets: readonly AssetDto[], locations: readonly InstallationLocationDto[], accountName?: string): string[] {
  const rawNames = [...locations.map((loc) => loc.name), ...hardwareAssets.map((asset) => asset.description), accountName ?? ''];
  const seen = new Set<string>();
  return rawNames.map((entry) => entry.trim()).filter((trimmed) => {
    const key = trimmed.toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function getInitialCheckinFields(visibleAssets: readonly AssetDto[], locations: readonly InstallationLocationDto[], accountName?: string) {
  const singleAsset = visibleAssets.length === 1 ? visibleAssets[0] : undefined;
  const selectedId = singleAsset?.id ?? '';
  return {
    selectedId,
    locationName: deriveDefaultLocationName(visibleAssets, selectedId ? [selectedId] : [], locations, accountName),
    subdivisionName: singleAsset?.locationSummary?.subdivisionName ?? '',
    pointName: singleAsset?.locationSummary?.pointName ?? '',
    proofMethod: 'QR_CODE' as const,
  };
}

export function resolveDrawerLocationState(params: {
  readonly locations: readonly InstallationLocationDto[]; readonly locationName: string;
  readonly pointName: string; readonly isIndoor: boolean;
}) {
  const activeLocation = matchExistingLocation(params.locations, params.locationName);
  const activePoint = matchExistingPoint(activeLocation, params.pointName);
  const isNewPoint = params.pointName.trim().length > 0 && activePoint === null;
  const effectiveIndoor = activePoint ? activePoint.isIndoor : isNewPoint && params.isIndoor;
  return { activeLocation, activePoint, isNewPoint, effectiveIndoor };
}

export function resolveDisplayedCoords(reading: CoordsInput | null, visibleAssets: readonly AssetDto[], selectedId: string, isSimulatedDev = false) {
  if (reading) return { ...reading, sourceLabel: isSimulatedDev ? 'GPS simulado (DEV)' : 'GPS capturado nesta sessão' };
  const saved = visibleAssets.find((asset) => asset.id === selectedId && asset.locationSummary?.latitude != null && asset.locationSummary?.longitude != null)?.locationSummary;
  if (saved && saved.latitude != null && saved.longitude != null) {
    return { latitude: saved.latitude, longitude: saved.longitude, accuracyMeters: saved.accuracyMeters ?? null, sourceLabel: 'Último GPS registrado' };
  }
  return { latitude: null, longitude: null, accuracyMeters: null, sourceLabel: undefined };
}

export function formatCheckinSavedNotice(outcome: string, closerLocationName: string | null | undefined, reading: CoordsInput | null): string {
  const coordsPart = reading ? ` · GPS: ${reading.latitude.toFixed(6)}, ${reading.longitude.toFixed(6)} (±${Math.round(reading.accuracyMeters)}m)` : '';
  const closerPart = closerLocationName ? ` · Próximo de "${closerLocationName}".` : '';
  return `Check-in concluído (${outcome})${coordsPart}${closerPart}`;
}

export function resolveVisibleAssets(hardwareAssets: readonly AssetDto[], scopedAssetIds?: readonly string[], initialSelectedIds?: readonly string[]) {
  const scopeIds = scopedAssetIds && scopedAssetIds.length > 0 ? scopedAssetIds : initialSelectedIds ?? [];
  return scopeIds.length > 0 ? hardwareAssets.filter((asset) => scopeIds.includes(asset.id)) : hardwareAssets;
}

export function computeCanValidate(visibleAssets: readonly AssetDto[], selectedId: string, savedByAsset: Readonly<Record<string, boolean>>): boolean {
  const selectedAsset = visibleAssets.find((asset) => asset.id === selectedId);
  return selectedAsset ? hasAssetGps(selectedAsset, savedByAsset) : visibleAssets.some((asset) => hasAssetGps(asset, savedByAsset));
}

export function getCheckinValidationError(selectedId: string, locationName: string, noSignal: boolean, hasReading: boolean): string | null {
  if (!selectedId) return 'Selecione o equipamento que deseja registrar ou validar.';
  if (!locationName.trim()) return 'Informe o local de instalação.';
  if (!noSignal && !hasReading) return 'Capture o GPS do dispositivo antes de registrar.';
  return null;
}
