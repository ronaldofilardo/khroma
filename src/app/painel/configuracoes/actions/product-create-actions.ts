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
      ...(equipmentPrice !== undefined ? { equipmentPrice } : {}),
      priceAmount:
        parseOptionalFormString(formData, 'priceAmount24') ??
        parseOptionalFormString(formData, 'priceAmount'),
      priceAmount36: parseOptionalFormString(formData, 'priceAmount36'),
      priceAmount48: parseOptionalFormString(formData, 'priceAmount48'),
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
