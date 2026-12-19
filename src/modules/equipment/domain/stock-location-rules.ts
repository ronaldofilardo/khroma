import type { EquipmentStatus } from './equipment-status';
import type {
  ActivationStateValue,
  StockLocationPrecision,
  TrackingContractCandidate,
  TrackingServiceActivation,
} from './stock-tracking-stage-types';

export type EquipmentGpsSnapshot = {
  readonly latitude: number;
  readonly longitude: number;
  readonly accuracyMeters: number | null;
  readonly installedAtIso: string | null;
};

export type ResolvedEquipmentLocation = {
  readonly gps: EquipmentGpsSnapshot | null;
  readonly consumerCep: string | null;
  readonly locationPrecision: StockLocationPrecision;
};

const ACTIVATION_PRIORITY: readonly ActivationStateValue[] = [
  'BLOQUEADO', 'ATIVO', 'AGUARDANDO_PAGAMENTO', 'AGUARDANDO_LOCALIZACAO',
];

export function deriveEffectiveActivationStatus(input: {
  readonly inventoryStatus: EquipmentStatus;
  readonly inventoryActivation: ActivationStateValue | null;
  readonly currentContract: TrackingContractCandidate | null;
  readonly childServices: readonly TrackingServiceActivation[];
}): ActivationStateValue | null {
  if (input.inventoryStatus !== 'INSTALADO' || !input.currentContract) return null;
  if (input.childServices.length > 0) {
    return ACTIVATION_PRIORITY.find((state) => input.childServices.some((svc) => svc.activationStatus === state)) ?? 'DESATIVADO';
  }
  const effective = input.inventoryActivation ?? input.currentContract.activationStatus;
  return input.currentContract.status === 'DESLIGADO' && effective === 'ATIVO' ? 'DESATIVADO' : effective;
}

export function resolveEquipmentLocation(input: {
  readonly includeLocation: boolean;
  readonly latitude?: unknown;
  readonly longitude?: unknown;
  readonly accuracyMeters?: number | null;
  readonly installedAt?: Date | null;
  readonly consumerCep?: string | null;
}): ResolvedEquipmentLocation {
  if (!input.includeLocation) return { gps: null, consumerCep: null, locationPrecision: 'NONE' };
  const trimmedCep = input.consumerCep?.trim() || null;
  const lat = input.latitude != null ? Number(input.latitude) : NaN;
  const lng = input.longitude != null ? Number(input.longitude) : NaN;
  if (Number.isFinite(lat) && Number.isFinite(lng)) {
    const accuracyMeters = input.accuracyMeters != null && Number.isFinite(input.accuracyMeters) ? input.accuracyMeters : null;
    const installedAtIso = input.installedAt instanceof Date ? input.installedAt.toISOString() : null;
    return { gps: { latitude: lat, longitude: lng, accuracyMeters, installedAtIso }, consumerCep: trimmedCep, locationPrecision: 'GPS' };
  }
  return { gps: null, consumerCep: trimmedCep, locationPrecision: trimmedCep ? 'CEP_ONLY' : 'NONE' };
}

export function formatBrazilianCep(rawCep: string): string {
  const digits = rawCep.replace(/\D/g, '');
  return digits.length === 8 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : rawCep.trim();
}
