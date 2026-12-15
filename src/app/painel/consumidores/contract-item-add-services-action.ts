'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { addAccountServices } from '@/modules/contracts/server/contract-item-add-services-service';
import {
  parseOptionalMarginInput,
  upsertActiveMarginForProducts,
} from '@/modules/billing/server/integrator-margin-upsert-service';

/** Server Action que vincula múltiplos serviços a um ou mais equipamentos ou à conta. */
export async function addAccountServicesAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const serviceIds = formData.getAll('serviceIds').map(String).filter((id) => id.length > 0);
    const parentItemIds = formData.getAll('parentItemIds').map(String).filter((id) => id.length > 0);
    const parentItemId = formData.get('parentItemId')
      ? String(formData.get('parentItemId')).trim()
      : undefined;

    const consumerAccountId = String(formData.get('consumerAccountId') ?? '');
    const marginInput = parseOptionalMarginInput(formData);
    const result = await addAccountServices(session, {
      consumerAccountId,
      parentItemId: parentItemId || undefined,
      parentItemIds: parentItemIds.length > 0 ? parentItemIds : undefined,
      serviceIds,
      contractTermMonths: formData.get('contractTermMonths') ?? undefined,
    });

    if (session.role === 'INTEGRADOR') {
      await upsertActiveMarginForProducts(session, {
        consumerAccountId,
        productIds: serviceIds,
        includeProducts: marginInput.includeProducts,
        marginPercent: marginInput.marginPercent,
      });
    }

    revalidatePath('/painel', 'layout');
    const skipNote =
      result.skippedCount > 0
        ? ` (${result.skippedCount} vínculo(s) duplicado(s) ignorado(s))`
        : '';
    return successFormState(
      `${result.createdCount} licença(s) de serviço adicionada(s) com sucesso${skipNote} (DESLIGADO — ative quando desejar).`,
    );
  } catch (error) {
    return failureFormState(error, formData);
  }
}
