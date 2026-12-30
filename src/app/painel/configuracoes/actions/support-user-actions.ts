'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { createSupportManagedUser } from '@/modules/hierarchy/server/support-user-management-create';

export async function createSupportManagedUserAction(
  _previousState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    await createSupportManagedUser(session, {
      fullName: formData.get('fullName'),
      email: formData.get('email'),
      document: formData.get('document'),
      role: formData.get('role'),
      organizationId: formData.get('organizationId'),
      password: formData.get('password'),
    });
    revalidatePath('/painel/configuracoes');
    return successFormState('Usuário cadastrado com sucesso.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}
