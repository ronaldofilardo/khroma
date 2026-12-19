import type { InstallationLocationDto } from '@/app/painel/consumidores/location-dto';

export function isBatchProofBlocked(
  locations: readonly InstallationLocationDto[],
  locationId: string,
  pointId: string,
  noSignal: boolean,
  accuracyMeters: number | undefined,
  maxAccuracyMeters: number,
): boolean {
  if (noSignal) return true;
  const point = locations.find((loc) => loc.id === locationId)?.points.find((pt) => pt.id === pointId);
  return Boolean(point?.isIndoor && accuracyMeters !== undefined && accuracyMeters > maxAccuracyMeters);
}

export function buildCheckinPayload(params: {
  readonly consumerAccountId: string;
  readonly locationId: string;
  readonly pointId: string;
  readonly kind: 'REGISTER' | 'VALIDATE';
  readonly proofMethod: 'QR_CODE' | 'SERIAL_MANUAL' | 'BATCH_LIST';
  readonly noSignal: boolean;
  readonly reason: string;
  readonly selectedIds: readonly string[];
  readonly relocationReasons: Readonly<Record<string, string>>;
  readonly reading: {
    readonly latitude: number;
    readonly longitude: number;
    readonly accuracyMeters: number;
    readonly capturedAt: string;
  } | null;
}) {
  return {
    consumerAccountId: params.consumerAccountId,
    locationId: params.locationId,
    pointId: params.pointId || null,
    kind: params.kind,
    proofMethod: params.proofMethod,
    noSignal: params.noSignal,
    latitude: params.noSignal ? null : (params.reading?.latitude ?? null),
    longitude: params.noSignal ? null : (params.reading?.longitude ?? null),
    accuracyMeters: params.noSignal ? null : (params.reading?.accuracyMeters ?? null),
    reason: params.reason.trim() || null,
    capturedAt: params.reading?.capturedAt ?? new Date().toISOString(),
    wasOffline: false,
    entries: params.selectedIds.map((contractItemId) => ({
      contractItemId,
      relocationReason: params.relocationReasons[contractItemId]?.trim() || null,
    })),
  };
}
