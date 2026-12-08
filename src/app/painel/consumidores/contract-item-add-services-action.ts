'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { addAccountServices } from '@/modules/contracts/server/contract-item-add-services-service';

/** Server Action que vincula múltiplos serviços a um equipamento ou conta a qualquer momento. */
export async function addAccountServicesAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const serviceIds = formData
      .getAll('serviceIds')
      .map(String)
      .filter((id) => id.length > 0);
    const parentItemId = formData.get('parentItemId')
      ? String(formData.get('parentItemId')).trim()
      : undefined;

    const result = await addAccountServices(session, {
      consumerAccountId: String(formData.get('consumerAccountId') ?? ''),
      parentItemId: parentItemId || undefined,
      serviceIds,
    });

    revalidatePath('/painel', 'layout');
    return successFormState(
      `${result.createdCount} serviço(s) adicionado(s) com sucesso (DESLIGADO — ative quando desejar).`,
    );
  } catch (error) {
    return failureFormState(error, formData);
  }
}
