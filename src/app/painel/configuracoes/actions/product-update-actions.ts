'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { updateFullProduct } from '@/modules/catalog/server/product-full-update-service';
import { parseOptionalFormString } from './form-fields';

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
    const equipmentPrice = isHardware ? parseOptionalFormString(formData, 'equipmentPrice') : undefined;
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
      ...(equipmentPrice !== undefined ? { equipmentPrice } : {}),
      active,
      priceAmount:
        parseOptionalFormString(formData, 'priceAmount24') ??
        parseOptionalFormString(formData, 'priceAmount'),
      priceAmount36: parseOptionalFormString(formData, 'priceAmount36'),
      priceAmount48: parseOptionalFormString(formData, 'priceAmount48'),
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
