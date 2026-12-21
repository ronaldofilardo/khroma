import type { GeolocationPolicyValues, LocationCheckinOutcome } from './location-types';

const MIN_RADIUS_METERS = 5;

const OUTCOME_PRIORITY: Record<LocationCheckinOutcome, number> = {
  VALID: 1,
  INTERNAL_QR_ONLY: 2,
  RELOCATED: 3,
  OUT_OF_RANGE_CONFIRMED: 4,
  NO_SIGNAL_EXCEPTION: 5,
};

export function isOfflineCheckinExpired(capturedAt: Date, syncedAt: Date, maxHours: number): boolean {
  return syncedAt.getTime() - capturedAt.getTime() > maxHours * 3600000;
}

export function isRadiusWithinLimit(radiusMeters: number, policy: GeolocationPolicyValues): boolean {
  return radiusMeters >= MIN_RADIUS_METERS && radiusMeters <= policy.maxPointRadiusMeters;
}

export function isLargeRadiusWarning(radiusMeters: number, policy: GeolocationPolicyValues): boolean {
  return radiusMeters >= policy.largeRadiusWarningMeters;
}

export function pickHigherPriorityOutcome(
  current: LocationCheckinOutcome,
  next: LocationCheckinOutcome,
): LocationCheckinOutcome {
  return OUTCOME_PRIORITY[next] > OUTCOME_PRIORITY[current] ? next : current;
}
