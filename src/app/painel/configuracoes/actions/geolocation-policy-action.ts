'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { GLOBAL_CACHE_TAGS, invalidateGlobalCacheTag } from '@/server/global-config-cache';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { updateGeolocationPolicy } from '@/modules/locations/server/geolocation-policy-service';

export async function updateGeolocationPolicyAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    await updateGeolocationPolicy(session, {
      maxRegisterAccuracyMeters: formData.get('maxRegisterAccuracyMeters'),
      defaultPointRadiusMeters: formData.get('defaultPointRadiusMeters'),
      maxPointRadiusMeters: formData.get('maxPointRadiusMeters'),
      largeRadiusWarningMeters: formData.get('largeRadiusWarningMeters'),
      pendingLocationSlaHours: formData.get('pendingLocationSlaHours'),
      offlineQueueMaxHours: formData.get('offlineQueueMaxHours'),
    });
    invalidateGlobalCacheTag(GLOBAL_CACHE_TAGS.GEOLOCATION_POLICY);
    revalidatePath('/painel/configuracoes');
    return successFormState('Política de geolocalização atualizada com sucesso.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}
