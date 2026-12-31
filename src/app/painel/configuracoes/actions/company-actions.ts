'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { GLOBAL_CACHE_TAGS, invalidateGlobalCacheTag } from '@/server/global-config-cache';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { updateCompany } from '@/modules/catalog/server/company-update-service';
import { parseOptionalFormString } from './form-fields';

/**
 * Server actions de empresa responsável (Fornecedor), com vínculo de produto (F6).
 */

type CompanyFormInput = {
  readonly companyId: string;
  readonly name: string;
  readonly active: boolean | undefined;
  readonly productId: string | undefined;
  readonly unlinkProductId: string | undefined;
  readonly confirmReplacement: boolean;
  readonly createNewProduct: boolean;
  readonly productCode: string | undefined;
  readonly productName: string | undefined;
  readonly productDescription: string | undefined;
  readonly isHardware: boolean;
  readonly hasComodato: boolean;
  readonly comodatoMonths: number | undefined;
  readonly priceAmount: string | undefined;
  readonly repassAmount: string | undefined;
  readonly supplierShareAmount: string | undefined;
  readonly gestorRepassAmount: string | undefined;
  readonly suporteRepassAmount: string | undefined;
};

/** Lê o formulário de empresa em um objeto pronto para o serviço. */
function parseCompanyForm(formData: FormData): CompanyFormInput {
  const comodatoMonths = parseOptionalFormString(formData, 'comodatoMonths');
  const active = formData.get('active');

  return {
    companyId: String(formData.get('companyId') ?? ''),
    name: String(formData.get('name') ?? ''),
    active: active !== null ? active === 'true' || active === 'on' : undefined,
    productId: parseOptionalFormString(formData, 'productId'),
    unlinkProductId: parseOptionalFormString(formData, 'unlinkProductId'),
    confirmReplacement:
      formData.get('confirmReplacement') === 'true' ||
      formData.get('confirmReplacement') === 'on',
    createNewProduct:
      formData.get('createNewProduct') === 'true' || formData.get('createNewProduct') === 'on',
    productCode: parseOptionalFormString(formData, 'productCode'),
    productName: parseOptionalFormString(formData, 'productName'),
    productDescription: parseOptionalFormString(formData, 'productDescription'),
    isHardware: formData.get('isHardware') === 'true' || formData.get('isHardware') === 'on',
    hasComodato: formData.get('hasComodato') === 'true' || formData.get('hasComodato') === 'on',
    comodatoMonths: comodatoMonths !== undefined ? Number(comodatoMonths) : undefined,
    priceAmount: parseOptionalFormString(formData, 'priceAmount'),
    repassAmount: parseOptionalFormString(formData, 'repassAmount'),
    supplierShareAmount: parseOptionalFormString(formData, 'supplierShareAmount'),
    gestorRepassAmount: parseOptionalFormString(formData, 'gestorRepassAmount'),
    suporteRepassAmount: parseOptionalFormString(formData, 'suporteRepassAmount'),
  };
}

export async function updateCompanyAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const input = parseCompanyForm(formData);

    await updateCompany(session, input);

    if (input.createNewProduct) {
      invalidateGlobalCacheTag(GLOBAL_CACHE_TAGS.ACTIVE_PRODUCTS_CATALOG);
    }
    revalidatePath('/painel', 'layout');
    return successFormState(
      input.createNewProduct || input.productId
        ? 'Empresa responsável e produtos vinculados com sucesso. Sincronizado com Catálogo.'
        : 'Empresa responsável atualizada com sucesso.',
    );
  } catch (error) {
    return failureFormState(error, formData);
  }
}
