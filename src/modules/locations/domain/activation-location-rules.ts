import type { ActivationLocationInput } from './location-types';

const MIN_BYPASS_REASON_LENGTH = 5;

export function hasEffectiveAnchoredLocation(subject: ActivationLocationInput): boolean {
  return (
    subject.hasAnchoredLocation ||
    Boolean(subject.parentHasAnchoredLocation) ||
    Boolean(subject.kitHasAnchoredLocation)
  );
}

export function evaluateLocationActivation(
  subject: ActivationLocationInput,
  bypassReason?: string | null,
): { readonly allowed: boolean; readonly viaBypass: boolean } {
  if (hasEffectiveAnchoredLocation(subject)) {
    return { allowed: true, viaBypass: false };
  }
  if ((bypassReason?.trim().length ?? 0) >= MIN_BYPASS_REASON_LENGTH) {
    return { allowed: true, viaBypass: true };
  }
  return { allowed: false, viaBypass: false };
}
