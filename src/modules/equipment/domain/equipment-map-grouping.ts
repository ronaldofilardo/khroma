import { deriveEntrySeverity, resolveEquipmentMapPoint, type CepCoordEntry, type RawMapEquipmentRow, type ResolvedMapPoint } from './equipment-map-location';
import type { MapEquipmentEntry, MapPinDto, MapPinSeverity, MapPrecisionFilter } from './equipment-map-types';

const MAX_PIN_ENTRIES = 50;
const SEVERITY_RANK: Record<MapPinSeverity, number> = { danger: 4, pending: 3, active: 2, transit: 1, neutral: 0 };

type PinAccumulator = {
  point: ResolvedMapPoint;
  readonly distributorName: string | null;
  readonly integratorName: string | null;
  readonly consumerName: string | null;
  severity: MapPinSeverity;
  totalEquipments: number;
  readonly entries: MapEquipmentEntry[];
};

function mergeIntoPin(map: Map<string, PinAccumulator>, row: RawMapEquipmentRow, point: ResolvedMapPoint): void {
  const severity = deriveEntrySeverity(row.inventoryStatus, row.effectiveActivationStatus);
  const entry: MapEquipmentEntry = {
    id: row.id, serialNumber: row.serialNumber, productCode: row.productCode, productName: row.productName,
    inventoryStatus: row.inventoryStatus, effectiveActivationStatus: row.effectiveActivationStatus, locationPrecision: point.precision,
  };
  const existing = map.get(point.pinKey);
  if (!existing) {
    map.set(point.pinKey, { point, distributorName: row.distributorName, integratorName: row.integratorName, consumerName: row.consumerName, severity, totalEquipments: 1, entries: [entry] });
    return;
  }
  existing.totalEquipments += 1;
  if (SEVERITY_RANK[severity] > SEVERITY_RANK[existing.severity]) existing.severity = severity;
  if (point.precision === 'GPS' && existing.point.precision === 'CEP_ONLY') existing.point = point;
  if (existing.entries.length < MAX_PIN_ENTRIES) existing.entries.push(entry);
}

function finalizePin(acc: PinAccumulator): MapPinDto {
  return {
    pinKey: acc.point.pinKey, locationKind: acc.point.locationKind, label: acc.point.label,
    distributorName: acc.distributorName, integratorName: acc.integratorName, consumerName: acc.consumerName,
    latitude: acc.point.latitude, longitude: acc.point.longitude, precision: acc.point.precision,
    accuracyMeters: acc.point.accuracyMeters, cep: acc.point.cep, city: acc.point.city, state: acc.point.state,
    severity: acc.severity, totalEquipments: acc.totalEquipments, entries: acc.entries,
    remainingCount: Math.max(0, acc.totalEquipments - acc.entries.length),
  };
}

export function groupEquipmentsIntoMapPins(
  rows: readonly RawMapEquipmentRow[],
  cepMap: Map<string, CepCoordEntry>,
  precisionFilter?: MapPrecisionFilter,
): { readonly pins: readonly MapPinDto[]; readonly plottedCount: number; readonly unplottedCount: number } {
  const buckets = new Map<string, PinAccumulator>();
  let plottedCount = 0;
  let unplottedCount = 0;
  for (const row of rows) {
    const point = resolveEquipmentMapPoint(row, cepMap);
    if (!point) { unplottedCount += 1; continue; }
    if (precisionFilter && point.precision !== precisionFilter) continue;
    plottedCount += 1;
    mergeIntoPin(buckets, row, point);
  }
  return { pins: [...buckets.values()].map(finalizePin), plottedCount, unplottedCount };
}
