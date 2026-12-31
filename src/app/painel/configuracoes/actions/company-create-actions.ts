'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { GLOBAL_CACHE_TAGS, invalidateGlobalCacheTag } from '@/server/global-config-cache';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { createCompany } from '@/modules/catalog/server/company-create-service';
import { parseOptionalFormString } from './form-fields';

export async function createCompanyAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    const rawProductId = formData.get('productId');
    const productId =
      rawProductId && String(rawProductId).trim() !== '' ? String(rawProductId).trim() : undefined;
    const confirmReplacement =
      formData.get('confirmReplacement') === 'true' || formData.get('confirmReplacement') === 'on';
    const createNewProduct =
      formData.get('createNewProduct') === 'true' || formData.get('createNewProduct') === 'on';
    const isHardware =
      formData.get('isHardware') === 'true' || formData.get('isHardware') === 'on';
    const hasComodato =
      formData.get('hasComodato') === 'true' || formData.get('hasComodato') === 'on';
    const rawMonths = formData.get('comodatoMonths');
    const comodatoMonths =
      rawMonths && String(rawMonths).trim() !== '' ? Number(rawMonths) : undefined;

    await createCompany(session, {
      name: String(formData.get('name') ?? ''),
      document: String(formData.get('document') ?? ''),
      productId,
      createNewProduct,
      productCode: parseOptionalFormString(formData, 'productCode'),
      productName: parseOptionalFormString(formData, 'productName'),
      productDescription: parseOptionalFormString(formData, 'productDescription'),
      isHardware,
      hasComodato,
      comodatoMonths,
      priceAmount: parseOptionalFormString(formData, 'priceAmount'),
      repassAmount: parseOptionalFormString(formData, 'repassAmount'),
      supplierShareAmount: parseOptionalFormString(formData, 'supplierShareAmount'),
      gestorRepassAmount: parseOptionalFormString(formData, 'gestorRepassAmount'),
      suporteRepassAmount: parseOptionalFormString(formData, 'suporteRepassAmount'),
      confirmReplacement,
    });

    if (createNewProduct) {
      invalidateGlobalCacheTag(GLOBAL_CACHE_TAGS.ACTIVE_PRODUCTS_CATALOG);
    }
    revalidatePath('/painel', 'layout');
    return successFormState(
      createNewProduct
        ? 'Empresa responsável e novo produto cadastrados e vinculados com sucesso.'
        : 'Empresa responsável cadastrada e vinculada com sucesso.',
    );
  } catch (error) {
    return failureFormState(error, formData);
  }
}
