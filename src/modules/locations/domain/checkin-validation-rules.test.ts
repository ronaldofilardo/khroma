import { describe, expect, it } from 'vitest';
import {
  evaluateCheckin,
  isLargeRadiusWarning,
  isOfflineCheckinExpired,
  isRadiusWithinLimit,
  pickHigherPriorityOutcome,
} from './checkin-validation-rules';
import type { CheckinEvaluationInput, GeolocationPolicyValues } from './location-types';

const POLICY: GeolocationPolicyValues = {
  maxRegisterAccuracyMeters: 30,
  defaultPointRadiusMeters: 50,
  maxPointRadiusMeters: 500,
  largeRadiusWarningMeters: 200,
  pendingLocationSlaHours: 48,
  offlineQueueMaxHours: 48,
};

function makeInput(overrides: Partial<CheckinEvaluationInput> = {}): CheckinEvaluationInput {
  return {
    kind: 'REGISTER',
    proofMethod: 'QR_CODE',
    requireStrongProof: false,
    isIndoor: false,
    noSignal: false,
    accuracyMeters: 12,
    distanceMeters: 10,
    radiusMeters: 50,
    policy: POLICY,
    reason: null,
    previousPointId: null,
    targetPointId: 'pt-1',
    relocationReason: null,
    ...overrides,
  };
}

describe('checkin-validation-rules', () => {
  it('aprova registro externo com precisão dentro do limite', () => {
    expect(evaluateCheckin(makeInput())).toMatchObject({ allowed: true, outcome: 'VALID' });
  });

  it('rejeita registro externo com precisão acima do limite', () => {
    const result = evaluateCheckin(makeInput({ accuracyMeters: 45 }));
    expect(result).toMatchObject({ allowed: false, rejectionCode: 'ACCURACY_EXCEEDED' });
  });

  it('aceita ponto interno com GPS fraco quando prova é QR_CODE', () => {
    const result = evaluateCheckin(makeInput({ isIndoor: true, accuracyMeters: 80, proofMethod: 'QR_CODE' }));
    expect(result).toMatchObject({ allowed: true, outcome: 'INTERNAL_QR_ONLY' });
  });

  it('bloqueia ponto interno com GPS fraco quando prova é BATCH_LIST', () => {
    const result = evaluateCheckin(makeInput({ isIndoor: true, accuracyMeters: 80, proofMethod: 'BATCH_LIST' }));
    expect(result).toMatchObject({ allowed: false, rejectionCode: 'INDOOR_REQUIRES_QR' });
  });

  it('bloqueia BATCH_LIST quando equipamento exige prova forte', () => {
    const result = evaluateCheckin(makeInput({ requireStrongProof: true, proofMethod: 'BATCH_LIST' }));
    expect(result).toMatchObject({ allowed: false, rejectionCode: 'STRONG_PROOF_REQUIRED' });
  });

  it('valida distância dentro de raio + precisão', () => {
    const result = evaluateCheckin(makeInput({ kind: 'VALIDATE', distanceMeters: 62, accuracyMeters: 15, radiusMeters: 50 }));
    expect(result).toMatchObject({ allowed: true, outcome: 'VALID', maxAllowedMeters: 65 });
  });

  it('rejeita validação fora do raio sem justificativa', () => {
    const result = evaluateCheckin(makeInput({ kind: 'VALIDATE', distanceMeters: 120, accuracyMeters: 10 }));
    expect(result).toMatchObject({ allowed: false, rejectionCode: 'OUT_OF_RANGE' });
  });

  it('aceita validação fora do raio com justificativa', () => {
    const result = evaluateCheckin(makeInput({ kind: 'VALIDATE', distanceMeters: 120, accuracyMeters: 10, reason: 'Portão lateral afastado' }));
    expect(result).toMatchObject({ allowed: true, outcome: 'OUT_OF_RANGE_CONFIRMED' });
  });

  it('exige justificativa para exceção sem sinal e bloqueia lote', () => {
    expect(evaluateCheckin(makeInput({ noSignal: true, proofMethod: 'BATCH_LIST' }))).toMatchObject({ allowed: false, rejectionCode: 'STRONG_PROOF_REQUIRED' });
    expect(evaluateCheckin(makeInput({ noSignal: true, reason: '' }))).toMatchObject({ allowed: false, rejectionCode: 'NO_SIGNAL_REASON_REQUIRED' });
    expect(evaluateCheckin(makeInput({ noSignal: true, reason: 'Subsolo sem cobertura' }))).toMatchObject({ allowed: true, outcome: 'NO_SIGNAL_EXCEPTION' });
  });

  it('exige motivo em relocação de ponto', () => {
    expect(evaluateCheckin(makeInput({ previousPointId: 'pt-old', targetPointId: 'pt-new' }))).toMatchObject({ allowed: false, rejectionCode: 'RELOCATION_REASON_REQUIRED' });
    expect(evaluateCheckin(makeInput({ previousPointId: 'pt-old', targetPointId: 'pt-new', relocationReason: 'Mudança de andar' }))).toMatchObject({ allowed: true, outcome: 'RELOCATED' });
  });

  it('avalia expiração da fila offline e limites de raio', () => {
    const capturedAt = new Date('2026-12-01T10:00:00.000Z');
    const syncedLate = new Date('2026-12-03T11:00:00.000Z');
    const syncedOnTime = new Date('2026-12-02T10:00:00.000Z');
    expect(isOfflineCheckinExpired(capturedAt, syncedLate, 48)).toBe(true);
    expect(isOfflineCheckinExpired(capturedAt, syncedOnTime, 48)).toBe(false);
    expect(isRadiusWithinLimit(50, POLICY)).toBe(true);
    expect(isRadiusWithinLimit(600, POLICY)).toBe(false);
    expect(isLargeRadiusWarning(250, POLICY)).toBe(true);
    expect(isLargeRadiusWarning(100, POLICY)).toBe(false);
  });

  it('limita accuracyMeters ao teto da política em VALIDATE', () => {
    const result = evaluateCheckin(makeInput({ kind: 'VALIDATE', distanceMeters: 90, accuracyMeters: 20_000, radiusMeters: 50 }));
    expect(result).toMatchObject({ allowed: false, rejectionCode: 'OUT_OF_RANGE', maxAllowedMeters: 80 });
  });

  it('trata local não ancorado (distanceMeters null) em VALIDATE e prioriza outcomes', () => {
    expect(evaluateCheckin(makeInput({ kind: 'VALIDATE', distanceMeters: null, accuracyMeters: 50 }))).toMatchObject({
      allowed: false,
      rejectionCode: 'LOCATION_NOT_ANCHORED',
    });
    expect(evaluateCheckin(makeInput({ kind: 'VALIDATE', distanceMeters: null, accuracyMeters: 15 }))).toMatchObject({
      allowed: true,
      outcome: 'VALID',
    });
    expect(pickHigherPriorityOutcome('RELOCATED', 'VALID')).toBe('RELOCATED');
    expect(pickHigherPriorityOutcome('VALID', 'OUT_OF_RANGE_CONFIRMED')).toBe('OUT_OF_RANGE_CONFIRMED');
  });
});
