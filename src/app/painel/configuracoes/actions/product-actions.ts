'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import {
  createFullProduct,
  updateFullProduct,
} from '@/modules/catalog/server/product-full-service';
import { parseOptionalFormString } from './form-fields';

/**
 * Server actions de produto (Sprint B) na versão completa (produto + repasses).
 * Contrato F6: falha vira `FormState` com valores preservados; sucesso limpa.
 */

export async function updateFullProductAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    const isHardware =
      formData.get('isHardware') === 'true' || formData.get('isHardware') === 'on';
    const hasComodato =
      formData.get('hasComodato') === 'true' || formData.get('hasComodato') === 'on';
    const rawMonths = formData.get('comodatoMonths');
    const comodatoMonths =
      rawMonths && String(rawMonths).trim() !== '' ? Number(rawMonths) : null;
    const rawActive = formData.get('active');
    const active = rawActive !== null ? rawActive === 'true' || rawActive === 'on' : undefined;

    const rawCompanyId = formData.get('companyId');
    const companyId =
      rawCompanyId && String(rawCompanyId).trim() !== ''
        ? String(rawCompanyId).trim()
        : null;
    const baseServiceId = parseOptionalFormString(formData, 'baseServiceId');
    const associatedServiceIds = formData
      .getAll('associatedServiceIds')
      .map(String)
      .filter((id) => id.length > 0);

    await updateFullProduct(session, {
      productId: String(formData.get('productId') ?? ''),
      name: String(formData.get('name') ?? ''),
      description: parseOptionalFormString(formData, 'description'),
      isHardware,
      hasComodato,
      comodatoMonths,
      active,
      priceAmount: parseOptionalFormString(formData, 'priceAmount'),
      companyId,
      repassAmount: parseOptionalFormString(formData, 'repassAmount'),
      khromaRepassAmount: parseOptionalFormString(formData, 'khromaRepassAmount'),
      xeqmateRepassAmount: parseOptionalFormString(formData, 'xeqmateRepassAmount'),
      sierraRepassAmount: parseOptionalFormString(formData, 'sierraRepassAmount'),
      mktRepassAmount: parseOptionalFormString(formData, 'mktRepassAmount'),
      omniRepassAmount: parseOptionalFormString(formData, 'omniRepassAmount'),
      gestorRepassAmount: parseOptionalFormString(formData, 'gestorRepassAmount'),
      baseServiceId,
      associatedServiceIds,
    });

    revalidatePath('/painel', 'layout');
    return successFormState('Produto e repasses atualizados com sucesso.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function createFullProductAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    const isHardware =
      formData.get('isHardware') === 'true' || formData.get('isHardware') === 'on';
    const hasComodato =
      isHardware && (formData.get('hasComodato') === 'true' || formData.get('hasComodato') === 'on');
    const rawMonths = hasComodato ? formData.get('comodatoMonths') : null;
    const comodatoMonths =
      rawMonths && String(rawMonths).trim() !== '' ? Number(rawMonths) : undefined;
    const repassAmount = hasComodato ? parseOptionalFormString(formData, 'repassAmount') : undefined;
    const baseServiceId = parseOptionalFormString(formData, 'baseServiceId');
    const associatedServiceIds = formData
      .getAll('associatedServiceIds')
      .map(String)
      .filter((id) => id.length > 0);

    await createFullProduct(session, {
      code: String(formData.get('code') ?? ''),
      name: String(formData.get('name') ?? ''),
      description: parseOptionalFormString(formData, 'description'),
      isHardware,
      hasComodato,
      comodatoMonths,
      priceAmount: parseOptionalFormString(formData, 'priceAmount'),
      priceValidFrom: parseOptionalFormString(formData, 'priceValidFrom'),
      companyId: parseOptionalFormString(formData, 'companyId'),
      repassAmount,
      linkValidFrom: parseOptionalFormString(formData, 'linkValidFrom'),
      participationActor: parseOptionalFormString(formData, 'participationActor'),
      participationRole: parseOptionalFormString(formData, 'participationRole'),
      shareAmount: parseOptionalFormString(formData, 'shareAmount'),
      participationValidFrom: parseOptionalFormString(formData, 'participationValidFrom'),
      khromaRepassAmount: parseOptionalFormString(formData, 'khromaRepassAmount'),
      xeqmateRepassAmount: parseOptionalFormString(formData, 'xeqmateRepassAmount'),
      sierraRepassAmount: parseOptionalFormString(formData, 'sierraRepassAmount'),
      mktRepassAmount: parseOptionalFormString(formData, 'mktRepassAmount'),
      omniRepassAmount: parseOptionalFormString(formData, 'omniRepassAmount'),
      gestorRepassAmount: parseOptionalFormString(formData, 'gestorRepassAmount'),
      baseServiceId,
      associatedServiceIds,
    });

    revalidatePath('/painel', 'layout');
    return successFormState('Produto completo cadastrado com sucesso.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}
