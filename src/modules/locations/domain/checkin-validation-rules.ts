import type {
  CheckinEvaluationInput,
  CheckinEvaluationResult,
  GeolocationPolicyValues,
  LocationCheckinOutcome,
} from './location-types';

const MIN_REASON_LENGTH = 5;
const MIN_RADIUS_METERS = 5;
const hasReason = (value?: string | null): boolean => (value?.trim().length ?? 0) >= MIN_REASON_LENGTH;
const reject = (code: string, message: string, distanceMeters: number | null, maxAllowedMeters: number | null): CheckinEvaluationResult =>
  ({ allowed: false, distanceMeters, maxAllowedMeters, rejectionCode: code, rejectionMessage: message });
const accept = (outcome: LocationCheckinOutcome, distanceMeters: number | null, maxAllowedMeters: number | null): CheckinEvaluationResult =>
  ({ allowed: true, outcome, distanceMeters, maxAllowedMeters });

export function isOfflineCheckinExpired(capturedAt: Date, syncedAt: Date, maxHours: number): boolean {
  return syncedAt.getTime() - capturedAt.getTime() > maxHours * 3600000;
}

export function isRadiusWithinLimit(radiusMeters: number, policy: GeolocationPolicyValues): boolean {
  return radiusMeters >= MIN_RADIUS_METERS && radiusMeters <= policy.maxPointRadiusMeters;
}

export function isLargeRadiusWarning(radiusMeters: number, policy: GeolocationPolicyValues): boolean {
  return radiusMeters >= policy.largeRadiusWarningMeters;
}

function evaluateRegister(input: CheckinEvaluationInput, relocated: boolean): CheckinEvaluationResult {
  const accuracy = input.accuracyMeters;
  if (accuracy === null || accuracy > input.policy.maxRegisterAccuracyMeters) {
    if (input.isIndoor && input.proofMethod === 'QR_CODE') {
      return accept(relocated ? 'RELOCATED' : 'INTERNAL_QR_ONLY', null, input.policy.maxRegisterAccuracyMeters);
    }
    const code = input.isIndoor ? 'INDOOR_REQUIRES_QR' : 'ACCURACY_EXCEEDED';
    const message = input.isIndoor
      ? 'Ponto interno com GPS fraco exige leitura de QR Code.'
      : `Precisão acima do limite máximo de ${input.policy.maxRegisterAccuracyMeters}m.`;
    return reject(code, message, null, input.policy.maxRegisterAccuracyMeters);
  }
  return accept(relocated ? 'RELOCATED' : 'VALID', null, input.policy.maxRegisterAccuracyMeters);
}

function evaluateValidate(input: CheckinEvaluationInput, relocated: boolean): CheckinEvaluationResult {
  const accuracy = input.accuracyMeters ?? 0;
  const maxAllowed = input.radiusMeters + accuracy;
  if (input.distanceMeters !== null && input.distanceMeters <= maxAllowed) {
    return accept(relocated ? 'RELOCATED' : 'VALID', input.distanceMeters, maxAllowed);
  }
  if (hasReason(input.reason)) return accept('OUT_OF_RANGE_CONFIRMED', input.distanceMeters, maxAllowed);
  return reject('OUT_OF_RANGE', 'Leitura fora da tolerância do local. Informe justificativa.', input.distanceMeters, maxAllowed);
}

export function evaluateCheckin(input: CheckinEvaluationInput): CheckinEvaluationResult {
  if (input.requireStrongProof && input.proofMethod === 'BATCH_LIST') {
    return reject('STRONG_PROOF_REQUIRED', 'Prova forte obrigatória para este equipamento.', input.distanceMeters, null);
  }
  if (input.noSignal) {
    if (input.proofMethod === 'BATCH_LIST') return reject('STRONG_PROOF_REQUIRED', 'Exceção sem sinal exige QR ou série.', null, null);
    if (!hasReason(input.reason)) return reject('NO_SIGNAL_REASON_REQUIRED', 'Informe justificativa para exceção sem sinal.', null, null);
    return accept('NO_SIGNAL_EXCEPTION', null, null);
  }
  const relocated = input.previousPointId !== null && input.previousPointId !== input.targetPointId;
  if (relocated && !hasReason(input.relocationReason)) {
    return reject('RELOCATION_REASON_REQUIRED', 'Informe justificativa para relocação do equipamento.', input.distanceMeters, null);
  }
  return input.kind === 'REGISTER' ? evaluateRegister(input, relocated) : evaluateValidate(input, relocated);
}
