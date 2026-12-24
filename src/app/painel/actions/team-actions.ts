'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { createCoordinator } from '@/modules/hierarchy/server/coordinator-create-service';
import { createEmployee } from '@/modules/hierarchy/server/employee-create-service';
import { setTeamMemberStatus } from '@/modules/hierarchy/server/team-member-status-service';

export async function createCoordinatorAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    await createCoordinator(session, {
      fullName: String(formData.get('fullName') ?? ''),
      email: String(formData.get('email') ?? ''),
      password: String(formData.get('password') ?? ''),
      managerOrganizationId: formData.get('managerOrganizationId')
        ? String(formData.get('managerOrganizationId'))
        : undefined,
    });

    revalidatePath('/painel');
    revalidatePath('/painel/equipe');
    return successFormState('Coordenador cadastrado com sucesso.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function createEmployeeAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    await createEmployee(session, {
      fullName: String(formData.get('fullName') ?? ''),
      email: String(formData.get('email') ?? ''),
      password: String(formData.get('password') ?? ''),
      integratorOrganizationId: formData.get('integratorOrganizationId')
        ? String(formData.get('integratorOrganizationId'))
        : undefined,
    });

    revalidatePath('/painel');
    revalidatePath('/painel/equipe');
    return successFormState('Funcionário cadastrado com sucesso.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function setTeamMemberStatusAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    await setTeamMemberStatus(session, {
      userId: String(formData.get('userId') ?? ''),
      status: String(formData.get('status') ?? ''),
    });
    revalidatePath('/painel');
    revalidatePath('/painel/equipe');
    return successFormState('Status do usuário atualizado com sucesso.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}
