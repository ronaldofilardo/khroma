export type LocationProofMethod = 'QR_CODE' | 'SERIAL_MANUAL' | 'BATCH_LIST';

export type LocationCheckinKind = 'REGISTER' | 'VALIDATE';

export type LocationCheckinOutcome =
  | 'VALID'
  | 'INTERNAL_QR_ONLY'
  | 'OUT_OF_RANGE_CONFIRMED'
  | 'RELOCATED'
  | 'NO_SIGNAL_EXCEPTION';

export type Coordinates = {
  readonly latitude: number;
  readonly longitude: number;
};

export type GeolocationPolicyValues = {
  readonly maxRegisterAccuracyMeters: number;
  readonly defaultPointRadiusMeters: number;
  readonly maxPointRadiusMeters: number;
  readonly largeRadiusWarningMeters: number;
  readonly pendingLocationSlaHours: number;
  readonly offlineQueueMaxHours: number;
};

export type LocationAnchorView = {
  readonly id: string;
  readonly name: string;
  readonly latitude: number;
  readonly longitude: number;
  readonly radiusMeters: number;
};

export type CheckinEvaluationInput = {
  readonly kind: LocationCheckinKind;
  readonly proofMethod: LocationProofMethod;
  readonly requireStrongProof: boolean;
  readonly isIndoor: boolean;
  readonly noSignal: boolean;
  readonly accuracyMeters: number | null;
  readonly distanceMeters: number | null;
  readonly radiusMeters: number;
  readonly policy: GeolocationPolicyValues;
  readonly reason?: string | null;
  readonly previousPointId: string | null;
  readonly targetPointId: string | null;
  readonly relocationReason?: string | null;
};

export type CheckinEvaluationResult = {
  readonly allowed: boolean;
  readonly outcome?: LocationCheckinOutcome;
  readonly distanceMeters: number | null;
  readonly maxAllowedMeters: number | null;
  readonly rejectionCode?: string;
  readonly rejectionMessage?: string;
};

export type ActivationLocationInput = {
  readonly hasAnchoredLocation: boolean;
  readonly parentHasAnchoredLocation?: boolean;
  readonly kitHasAnchoredLocation?: boolean;
};
