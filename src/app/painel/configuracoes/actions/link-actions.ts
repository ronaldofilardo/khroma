'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { createProductLink } from '@/modules/catalog/server/product-link-create-service';
import { endProductLink } from '@/modules/catalog/server/product-link-end-service';

/**
 * Server actions de vínculo produto × empresa em vigência (F6).
 * Contrato F6: falha vira `FormState` com valores preservados; sucesso limpa.
 */

export async function createProductLinkAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    const rawRepass = formData.get('repassAmount');
    const repassAmount = rawRepass ? String(rawRepass) : undefined;

    await createProductLink(session, {
      productId: String(formData.get('productId') ?? ''),
      companyId: String(formData.get('companyId') ?? ''),
      repassAmount,
      validFrom: String(formData.get('validFrom') ?? ''),
    });

    revalidatePath('/painel', 'layout');
    return successFormState('Vínculo produto × empresa criado com sucesso.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function endProductLinkAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    const linkId = String(formData.get('linkId') ?? '');
    const validTo = formData.get('validTo') ? String(formData.get('validTo')) : undefined;

    await endProductLink(session, { linkId, validTo });

    revalidatePath('/painel', 'layout');
    return successFormState('Vínculo com a empresa (Fornecedor) encerrado com sucesso.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}
