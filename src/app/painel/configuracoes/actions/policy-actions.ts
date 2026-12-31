'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { GLOBAL_CACHE_TAGS, invalidateGlobalCacheTag } from '@/server/global-config-cache';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { createDelinquencyPolicy } from '@/modules/catalog/server/delinquency-policy-service';

/**
 * Server action de política de inadimplência versionada (F6).
 */

export async function createDelinquencyPolicyAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    await createDelinquencyPolicy(session, {
      blockAfterDays: String(formData.get('blockAfterDays') ?? ''),
      toleranceDays: String(formData.get('toleranceDays') ?? ''),
      validFrom: String(formData.get('validFrom') ?? ''),
    });

    invalidateGlobalCacheTag(GLOBAL_CACHE_TAGS.DELINQUENCY_POLICIES);
    revalidatePath('/painel', 'layout');
    return successFormState('Política de inadimplência versionada com sucesso.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}
