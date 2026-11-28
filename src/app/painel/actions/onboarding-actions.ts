'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import {
  completeOnboardingStep,
  dismissOnboarding,
  resetOnboarding,
} from '@/modules/onboarding/server/onboarding-service';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';

export async function completeOnboardingStepAction(
  stepId: string,
  totalSteps = 4,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    await completeOnboardingStep(session, stepId, totalSteps);
    revalidatePath('/painel');
    return successFormState('Etapa do onboarding atualizada com sucesso.');
  } catch (error) {
    return failureFormState(error);
  }
}

export async function dismissOnboardingAction(): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    await dismissOnboarding(session);
    revalidatePath('/painel');
    return successFormState('Guia de onboarding ocultado.');
  } catch (error) {
    return failureFormState(error);
  }
}

export async function resetOnboardingAction(): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    await resetOnboarding(session);
    revalidatePath('/painel');
    return successFormState('Guia de onboarding reativado.');
  } catch (error) {
    return failureFormState(error);
  }
}
