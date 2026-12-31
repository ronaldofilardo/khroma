'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { GLOBAL_CACHE_TAGS, invalidateGlobalCacheTag } from '@/server/global-config-cache';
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

    invalidateGlobalCacheTag(GLOBAL_CACHE_TAGS.SUPPORT_DEADLINE_CONFIGS);
    revalidatePath('/painel', 'layout');
    return successFormState('Prazos do fechamento versionados com sucesso.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}
