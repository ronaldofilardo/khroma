'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { createFullProduct } from '@/modules/catalog/server/product-full-create-service';
import { parseOptionalFormString } from './form-fields';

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
    const equipmentPrice = isHardware ? parseOptionalFormString(formData, 'equipmentPrice') : undefined;
    const baseServiceIds = formData
      .getAll('baseServiceIds')
      .map(String)
      .filter((id) => id.length > 0);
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
      ...(equipmentPrice !== undefined ? { equipmentPrice } : {}),
      companyId: parseOptionalFormString(formData, 'companyId'),
      repassAmount,
      linkValidFrom: parseOptionalFormString(formData, 'linkValidFrom'),
      participationActor: parseOptionalFormString(formData, 'participationActor'),
      participationRole: parseOptionalFormString(formData, 'participationRole'),
      shareAmount: parseOptionalFormString(formData, 'shareAmount'),
      participationValidFrom: parseOptionalFormString(formData, 'participationValidFrom'),
      xeqmateRepassAmount: parseOptionalFormString(formData, 'xeqmateRepassAmount'),
      sierraRepassAmount: parseOptionalFormString(formData, 'sierraRepassAmount'),
      mktRepassAmount: parseOptionalFormString(formData, 'mktRepassAmount'),
      omniRepassAmount: parseOptionalFormString(formData, 'omniRepassAmount'),
      baseServiceIds,
      associatedServiceIds,
    });

    revalidatePath('/painel', 'layout');
    return successFormState('Produto completo cadastrado com sucesso.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}
