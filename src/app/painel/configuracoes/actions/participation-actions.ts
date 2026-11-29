'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { createParticipation } from '@/modules/catalog/server/participation-create-service';
import { approveParticipation } from '@/modules/catalog/server/participation-approval-service';
import { updateParticipation } from '@/modules/catalog/server/participation-update-service';

/**
 * Server actions de participação de receita: criação em RASCUNHO, aprovação e edição (F6).
 */

export async function createParticipationAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    const rawAmount = formData.get('shareAmount');
    const shareAmount = rawAmount ? String(rawAmount) : undefined;
    const rawPercent = formData.get('sharePercent');
    const sharePercent = rawPercent ? String(rawPercent) : undefined;

    await createParticipation(session, {
      productId: String(formData.get('productId') ?? ''),
      actor: String(formData.get('actor') ?? ''),
      role: String(formData.get('role') ?? ''),
      shareAmount,
      sharePercent,
      validFrom: String(formData.get('validFrom') ?? ''),
    });

    revalidatePath('/painel', 'layout');
    return successFormState('Participação criada como RASCUNHO. Aprove para usá-la na divisão.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function approveParticipationAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    await approveParticipation(session, String(formData.get('participationId') ?? ''));

    revalidatePath('/painel', 'layout');
    return successFormState('Participação aprovada e já utilizável na divisão de receita.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function updateParticipationAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    const rawRole = formData.get('role');
    const role = rawRole ? String(rawRole) : undefined;
    const rawAmount = formData.get('shareAmount');
    const shareAmount = rawAmount ? String(rawAmount) : undefined;
    const rawPercent = formData.get('sharePercent');
    const sharePercent = rawPercent ? String(rawPercent) : undefined;

    await updateParticipation(session, {
      participationId: String(formData.get('participationId') ?? ''),
      shareAmount,
      sharePercent,
      role,
    });

    revalidatePath('/painel', 'layout');
    return successFormState('Regra de participação atualizada com sucesso.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}
