const trimOrNull = (value: string): string | null => value.trim() || null;

function resolveReadingFields(
  noSignal: boolean,
  reading: { readonly latitude: number; readonly longitude: number; readonly accuracyMeters: number; readonly capturedAt: string } | null,
) {
  if (noSignal || !reading) {
    return { latitude: null, longitude: null, accuracyMeters: null, capturedAt: new Date().toISOString() };
  }
  return {
    latitude: reading.latitude,
    longitude: reading.longitude,
    accuracyMeters: reading.accuracyMeters,
    capturedAt: reading.capturedAt,
  };
}

export function isBatchProofBlocked(
  isIndoor: boolean,
  noSignal: boolean,
  accuracyMeters: number | undefined,
  maxAccuracyMeters: number,
): boolean {
  if (noSignal) return true;
  return Boolean(isIndoor && accuracyMeters !== undefined && accuracyMeters > maxAccuracyMeters);
}

export function buildCheckinPayload(params: {
  readonly consumerAccountId: string;
  readonly locationId: string | null;
  readonly locationName: string;
  readonly subdivisionName: string;
  readonly pointId: string | null;
  readonly pointName: string;
  readonly isIndoor: boolean;
  readonly kind: 'REGISTER' | 'VALIDATE';
  readonly proofMethod: 'QR_CODE' | 'SERIAL_MANUAL' | 'BATCH_LIST';
  readonly noSignal: boolean;
  readonly reason: string;
  readonly selectedIds: readonly string[];
  readonly relocationReasons: Readonly<Record<string, string>>;
  readonly reading: { readonly latitude: number; readonly longitude: number; readonly accuracyMeters: number; readonly capturedAt: string } | null;
}) {
  return {
    consumerAccountId: params.consumerAccountId,
    locationId: params.locationId,
    locationName: trimOrNull(params.locationName),
    subdivisionName: trimOrNull(params.subdivisionName),
    pointId: params.pointId,
    pointName: trimOrNull(params.pointName),
    isIndoor: params.isIndoor,
    kind: params.kind,
    proofMethod: params.proofMethod,
    noSignal: params.noSignal,
    ...resolveReadingFields(params.noSignal, params.reading),
    reason: trimOrNull(params.reason),
    wasOffline: false,
    entries: params.selectedIds.map((contractItemId) => ({
      contractItemId,
      relocationReason: trimOrNull(params.relocationReasons[contractItemId] ?? ''),
    })),
  };
}
