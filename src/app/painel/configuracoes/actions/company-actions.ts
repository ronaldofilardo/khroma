'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { createCompany, updateCompany } from '@/modules/catalog/server/company-service';
import { parseOptionalFormString } from './form-fields';

/**
 * Server actions de empresa responsável (SPE), com vínculo de produto (F6).
 */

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
      speShareAmount: parseOptionalFormString(formData, 'speShareAmount'),
      gestorRepassAmount: parseOptionalFormString(formData, 'gestorRepassAmount'),
      suporteRepassAmount: parseOptionalFormString(formData, 'suporteRepassAmount'),
      confirmReplacement,
    });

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
  readonly speShareAmount: string | undefined;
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
    speShareAmount: parseOptionalFormString(formData, 'speShareAmount'),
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
