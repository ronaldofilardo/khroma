/**
 * Regras puras de negócio para Onboarding e Operação Solo (R-03).
 */

export function calculateOnboardingProgress(
  completedSteps: readonly string[],
  totalSteps: number,
): number {
  if (totalSteps <= 0) return 100;
  const count = completedSteps.length;
  const progress = Math.round((count / totalSteps) * 100);
  return Math.min(100, Math.max(0, progress));
}

export function isStepCompleted(
  stepId: string,
  completedSteps: readonly string[],
): boolean {
  return completedSteps.includes(stepId);
}

export function markStepAsCompleted(
  stepId: string,
  currentSteps: readonly string[],
): string[] {
  if (currentSteps.includes(stepId)) {
    return [...currentSteps];
  }
  return [...currentSteps, stepId];
}

export function isSoloEligible(stepId: string): boolean {
  const soloSteps = ['GESTOR_TEAM', 'INTEGRADOR_TEAM'];
  return soloSteps.includes(stepId);
}
