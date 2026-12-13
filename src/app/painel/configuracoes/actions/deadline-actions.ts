'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { createDeadlineConfig } from '@/modules/billing/server/closing-deadline-config-service';

/**
 * Server action de prazos do fechamento, versionados (F36.3).
 */
export async function createDeadlineConfigAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    await createDeadlineConfig(session, {
      contestationDays: String(formData.get('contestationDays') ?? ''),
      minDaysBeforeDue: String(formData.get('minDaysBeforeDue') ?? ''),
      validFrom: String(formData.get('validFrom') ?? ''),
    });

    revalidatePath('/painel', 'layout');
    return successFormState('Prazos do fechamento versionados com sucesso.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}
