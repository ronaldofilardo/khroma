import { describe, expect, it } from 'vitest';
import {
  calculateOnboardingProgress,
  isSoloEligible,
  isStepCompleted,
  markStepAsCompleted,
} from './onboarding-rules';

describe('onboarding-rules', () => {
  it('calcula progresso corretamente', () => {
    expect(calculateOnboardingProgress([], 4)).toBe(0);
    expect(calculateOnboardingProgress(['step1'], 4)).toBe(25);
    expect(calculateOnboardingProgress(['step1', 'step2'], 4)).toBe(50);
    expect(calculateOnboardingProgress(['step1', 'step2', 'step3', 'step4'], 4)).toBe(100);
    expect(calculateOnboardingProgress([], 0)).toBe(100);
  });

  it('verifica se etapa está concluída', () => {
    expect(isStepCompleted('CATALOG', ['CATALOG', 'TERMS'])).toBe(true);
    expect(isStepCompleted('TEAM', ['CATALOG', 'TERMS'])).toBe(false);
  });

  it('adiciona etapa sem duplicar', () => {
    const updated = markStepAsCompleted('STEP_1', ['EXISTING']);
    expect(updated).toEqual(['EXISTING', 'STEP_1']);

    const duplicate = markStepAsCompleted('EXISTING', ['EXISTING']);
    expect(duplicate).toEqual(['EXISTING']);
  });

  it('identifica etapas elegíveis para dispensa de operação solo', () => {
    expect(isSoloEligible('GESTOR_TEAM')).toBe(true);
    expect(isSoloEligible('INTEGRADOR_TEAM')).toBe(true);
    expect(isSoloEligible('CATALOG')).toBe(false);
    expect(isSoloEligible('TERMS')).toBe(false);
  });
});
