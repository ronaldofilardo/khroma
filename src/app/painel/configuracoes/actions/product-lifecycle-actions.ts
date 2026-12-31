'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { GLOBAL_CACHE_TAGS, invalidateGlobalCacheTag } from '@/server/global-config-cache';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { archiveProduct, setProductActive } from '@/modules/catalog/server/product-lifecycle-service';

/** Server Action de ativação/inativação de produto ou serviço no catálogo do SUPORTE. */
export async function setProductActiveAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const active = formData.get('active') === 'true';

    const updated = await setProductActive(session, {
      productId: String(formData.get('productId') ?? ''),
      active,
    });

    invalidateGlobalCacheTag(GLOBAL_CACHE_TAGS.ACTIVE_PRODUCTS_CATALOG);
    revalidatePath('/painel', 'layout');
    revalidatePath('/painel/configuracoes');
    return successFormState(
      updated.active
        ? `Produto "${updated.code}" ativado com sucesso.`
        : `Produto "${updated.code}" inativado com sucesso.`,
    );
  } catch (error) {
    return failureFormState(error, formData);
  }
}

/** Server Action de exclusão lógica (soft delete) de produto ou serviço sem vínculos ativos. */
export async function archiveProductAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    const archived = await archiveProduct(session, {
      productId: String(formData.get('productId') ?? ''),
      confirmCode: String(formData.get('confirmCode') ?? ''),
    });

    invalidateGlobalCacheTag(GLOBAL_CACHE_TAGS.ACTIVE_PRODUCTS_CATALOG);
    revalidatePath('/painel', 'layout');
    revalidatePath('/painel/configuracoes');
    return successFormState(`Produto "${archived.code}" excluído do catálogo com sucesso.`);
  } catch (error) {
    return failureFormState(error, formData);
  }
}
