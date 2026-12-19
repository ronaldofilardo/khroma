import type { EquipmentStatus } from './equipment-status';
import type { MapPinLocationKind, MapPinSeverity } from './equipment-map-types';
import type { CepCoordEntry, RawMapEquipmentRow, ResolvedMapPoint } from './equipment-map-raw-types';
import type { ActivationStateValue } from './stock-tracking-stage-types';

export type { CepCoordEntry, RawMapEquipmentRow, ResolvedMapPoint };

const INTEGRATOR_STATUSES = new Set<EquipmentStatus>(['CONSIGNADO_INTEGRADOR', 'EM_TRANSITO_INTEGRADOR']);
const MANAGER_STATUSES = new Set<EquipmentStatus>(['ESTOQUE_GESTOR', 'EM_TRANSITO_GESTOR']);
const TRANSIT_STATUSES = new Set<EquipmentStatus>(['EM_TRANSITO_GESTOR', 'ESTOQUE_GESTOR', 'EM_TRANSITO_INTEGRADOR', 'CONSIGNADO_INTEGRADOR']);

export function normalizeCepDigits(rawCep: string | null | undefined): string | null {
  if (!rawCep) return null;
  const digits = rawCep.replace(/\D/g, '');
  return digits.length === 8 ? digits : null;
}

function pointFromCep(cepRaw: string | null, cepMap: Map<string, CepCoordEntry>, pinKey: string, locationKind: MapPinLocationKind, label: string): ResolvedMapPoint | null {
  const cep = normalizeCepDigits(cepRaw);
  const coord = cep ? cepMap.get(cep) : undefined;
  return coord ? { pinKey, locationKind, label, latitude: coord.latitude, longitude: coord.longitude, precision: 'CEP_ONLY', accuracyMeters: null, cep, city: coord.city, state: coord.state } : null;
}

function resolveGpsPoint(row: RawMapEquipmentRow): ResolvedMapPoint | null {
  const label = row.installationLocationName ?? row.consumerName ?? 'Cliente';
  const cep = normalizeCepDigits(row.consumerCep);
  if (row.contractLat != null && row.contractLng != null) {
    const pinKey = row.installationLocationId ? `LOCATION:${row.installationLocationId}` : `CLIENT:${row.consumerAccountId}`;
    return { pinKey, locationKind: 'CLIENT', label, latitude: row.contractLat, longitude: row.contractLng, precision: 'GPS', accuracyMeters: row.contractAccuracy, cep, city: null, state: null };
  }
  if (row.locationLat != null && row.locationLng != null && row.installationLocationId) {
    return { pinKey: `LOCATION:${row.installationLocationId}`, locationKind: 'CLIENT', label, latitude: row.locationLat, longitude: row.locationLng, precision: 'GPS', accuracyMeters: row.locationAccuracy, cep, city: null, state: null };
  }
  return null;
}

function resolveCepFallback(row: RawMapEquipmentRow, cepMap: Map<string, CepCoordEntry>): ResolvedMapPoint | null {
  if (row.consumerAccountId) return pointFromCep(row.consumerCep, cepMap, `CLIENT:${row.consumerAccountId}`, 'CLIENT', row.consumerName ?? 'Cliente');
  if (INTEGRATOR_STATUSES.has(row.inventoryStatus) && row.assignedOrgId) return pointFromCep(row.integratorCep, cepMap, `INTEGRATOR:${row.assignedOrgId}`, 'INTEGRATOR', row.integratorName ?? 'Integrador');
  if (MANAGER_STATUSES.has(row.inventoryStatus) && row.distributorOrgId) return pointFromCep(row.distributorCep, cepMap, `MANAGER:${row.distributorOrgId}`, 'MANAGER', row.distributorName ?? 'Gestor');
  return null;
}

export function resolveEquipmentMapPoint(row: RawMapEquipmentRow, cepMap: Map<string, CepCoordEntry>): ResolvedMapPoint | null {
  return resolveGpsPoint(row) ?? resolveCepFallback(row, cepMap);
}

export function deriveEntrySeverity(inventoryStatus: EquipmentStatus, effectiveActivationStatus: ActivationStateValue | null): MapPinSeverity {
  if (effectiveActivationStatus === 'BLOQUEADO' || inventoryStatus === 'RMA_DEFEITO') return 'danger';
  if (effectiveActivationStatus === 'AGUARDANDO_PAGAMENTO' || effectiveActivationStatus === 'AGUARDANDO_LOCALIZACAO') return 'pending';
  if (effectiveActivationStatus === 'ATIVO' || inventoryStatus === 'INSTALADO') return 'active';
  return TRANSIT_STATUSES.has(inventoryStatus) ? 'transit' : 'neutral';
}
