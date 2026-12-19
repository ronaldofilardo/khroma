import type { EquipmentStatus } from './equipment-status';
import type { MapPinLocationKind, MapPrecisionFilter } from './equipment-map-types';
import type { ActivationStateValue } from './stock-tracking-stage-types';

export type CepCoordEntry = {
  readonly latitude: number;
  readonly longitude: number;
  readonly city: string | null;
  readonly state: string | null;
};

export type RawMapEquipmentRow = {
  readonly id: string;
  readonly serialNumber: string;
  readonly productCode: string;
  readonly productName: string;
  readonly inventoryStatus: EquipmentStatus;
  readonly effectiveActivationStatus: ActivationStateValue | null;
  readonly consumerAccountId: string | null;
  readonly consumerName: string | null;
  readonly consumerCep: string | null;
  readonly assignedOrgId: string | null;
  readonly integratorName: string | null;
  readonly integratorCep: string | null;
  readonly distributorOrgId: string | null;
  readonly distributorName: string | null;
  readonly distributorCep: string | null;
  readonly installationLocationId: string | null;
  readonly installationLocationName: string | null;
  readonly contractLat: number | null;
  readonly contractLng: number | null;
  readonly contractAccuracy: number | null;
  readonly locationLat: number | null;
  readonly locationLng: number | null;
  readonly locationAccuracy: number | null;
};

export type ResolvedMapPoint = {
  readonly pinKey: string;
  readonly locationKind: MapPinLocationKind;
  readonly label: string;
  readonly latitude: number;
  readonly longitude: number;
  readonly precision: MapPrecisionFilter;
  readonly accuracyMeters: number | null;
  readonly cep: string | null;
  readonly city: string | null;
  readonly state: string | null;
};
