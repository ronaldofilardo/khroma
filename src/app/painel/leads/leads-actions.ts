'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { assignLead, updateLeadStatus } from '@/modules/leads/server/lead-assignment-service';
import { delegateLeadToIntegrator } from '@/modules/leads/server/lead-delegation-service';
import { upsertDddRoute } from '@/modules/leads/server/ddd-route-service';

export async function assignLeadAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    await assignLead(session, {
      leadId: String(formData.get('leadId') ?? ''),
      assignedOrgId: String(formData.get('assignedOrgId') ?? ''),
      reason: formData.get('reason') ? String(formData.get('reason')) : undefined,
    });

    revalidatePath('/painel/leads');
    revalidatePath('/painel/meus-leads');
    return successFormState('Lead atribuído com sucesso.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function delegateLeadAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    const result = await delegateLeadToIntegrator(session, {
      leadId: String(formData.get('leadId') ?? ''),
      integratorOrgId: String(formData.get('integratorOrgId') ?? ''),
      notes: formData.get('notes') ? String(formData.get('notes')) : undefined,
    });

    revalidatePath('/painel/leads');
    revalidatePath('/painel/meus-leads');
    return successFormState(`Lead vinculado com sucesso ao integrador "${result.integratorName}".`);
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function updateLeadStatusAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    const status = String(formData.get('status') ?? '') as 'CONVERTED' | 'DISCARDED';
    await updateLeadStatus(session, {
      leadId: String(formData.get('leadId') ?? ''),
      status,
      details: formData.get('details') ? String(formData.get('details')) : undefined,
    });

    revalidatePath('/painel/leads');
    revalidatePath('/painel/meus-leads');
    return successFormState(`Lead marcado como ${status === 'CONVERTED' ? 'Convertido' : 'Descartado'}.`);
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function upsertDddRouteAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    const rawActive = formData.get('active');
    const active = rawActive === 'true' || rawActive === 'on';

    await upsertDddRoute(session, {
      ddd: String(formData.get('ddd') ?? ''),
      regionName: String(formData.get('regionName') ?? ''),
      responsibleType: String(formData.get('responsibleType') ?? 'GESTOR'),
      responsibleOrgId: String(formData.get('responsibleOrgId') ?? ''),
      active,
    });

    revalidatePath('/painel/rotas-ddd');
    return successFormState('Rota de DDD salva com sucesso.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}
