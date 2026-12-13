'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { placeIntegratorInCustody } from '@/modules/hierarchy/server/integrator-custody-service';

export async function placeIntegratorInCustodyAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    await placeIntegratorInCustody(session, {
      integratorOrganizationId: String(formData.get('integratorOrganizationId') ?? ''),
      reason: String(formData.get('reason') ?? ''),
    });
    revalidatePath('/painel', 'layout');
    return successFormState('Carteira do integrador colocada em custódia.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}
