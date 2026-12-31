'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { GLOBAL_CACHE_TAGS, invalidateGlobalCacheTag } from '@/server/global-config-cache';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { createLicensePrice } from '@/modules/catalog/server/license-price-service';

/**
 * Server action de preço de licença por produto (F6).
 * Contrato F6: falha vira `FormState` com valores preservados; sucesso limpa.
 */

export async function createLicensePriceAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    await createLicensePrice(session, {
      productId: String(formData.get('productId') ?? ''),
      termMonths: formData.get('termMonths') ? Number(formData.get('termMonths')) : 24,
      amount: String(formData.get('amount') ?? ''),
      validFrom: String(formData.get('validFrom') ?? ''),
    });

    invalidateGlobalCacheTag(GLOBAL_CACHE_TAGS.ACTIVE_PRODUCTS_CATALOG);
    revalidatePath('/painel', 'layout');
    return successFormState('Preço de licença cadastrado com sucesso.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}
