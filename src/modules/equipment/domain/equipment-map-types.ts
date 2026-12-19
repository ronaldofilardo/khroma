import type { EquipmentStatus } from './equipment-status';
import type { ActivationStateValue } from './stock-tracking-stage-types';

export const MAP_LOCATION_SCOPES = ['ALL', 'CLIENT', 'INTEGRATOR', 'MANAGER'] as const;
export type MapLocationScope = (typeof MAP_LOCATION_SCOPES)[number];

export const MAP_PRECISION_FILTERS = ['GPS', 'CEP_ONLY'] as const;
export type MapPrecisionFilter = (typeof MAP_PRECISION_FILTERS)[number];

export type MapPinLocationKind = Exclude<MapLocationScope, 'ALL'>;
export type MapPinSeverity = 'danger' | 'pending' | 'active' | 'transit' | 'neutral';

export type MapEquipmentEntry = {
  readonly id: string;
  readonly serialNumber: string;
  readonly productCode: string;
  readonly productName: string;
  readonly inventoryStatus: EquipmentStatus;
  readonly effectiveActivationStatus: ActivationStateValue | null;
  readonly locationPrecision: MapPrecisionFilter;
};

export type MapPinDto = {
  readonly pinKey: string;
  readonly locationKind: MapPinLocationKind;
  readonly label: string;
  readonly distributorName: string | null;
  readonly integratorName: string | null;
  readonly consumerName: string | null;
  readonly latitude: number;
  readonly longitude: number;
  readonly precision: MapPrecisionFilter;
  readonly accuracyMeters: number | null;
  readonly cep: string | null;
  readonly city: string | null;
  readonly state: string | null;
  readonly severity: MapPinSeverity;
  readonly totalEquipments: number;
  readonly entries: readonly MapEquipmentEntry[];
  readonly remainingCount: number;
};

export type MapOrgOption = {
  readonly id: string;
  readonly name: string;
  readonly managerId: string | null;
};

export type EquipmentMapResponseDto = {
  readonly pins: readonly MapPinDto[];
  readonly totalEquipments: number;
  readonly plottedCount: number;
  readonly unplottedCount: number;
  readonly pendingGeocodeCount: number;
  readonly truncated: boolean;
  readonly distributors: readonly MapOrgOption[];
  readonly integrators: readonly MapOrgOption[];
  readonly fetchedAtIso: string;
};
