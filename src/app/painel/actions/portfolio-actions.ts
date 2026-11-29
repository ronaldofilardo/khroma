'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { toggleActorStatus } from '@/modules/hierarchy/server/actor-status-service';
import { assignIntegratorToManager } from '@/modules/hierarchy/server/integrator-assignment-service';
import { transferPortfolio } from '@/modules/hierarchy/server/portfolio-transfer-service';

export async function transferPortfolioAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    const result = await transferPortfolio(session, {
      fromManagerOrgId: String(formData.get('fromManagerOrgId') ?? ''),
      toManagerOrgId: String(formData.get('toManagerOrgId') ?? ''),
      reason: String(formData.get('reason') ?? ''),
    });

    revalidatePath('/painel', 'layout');
    return successFormState(
      `Carteira transferida: ${result.transferredCount} integrador(es) movidos.`,
    );
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function assignIntegratorAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    await assignIntegratorToManager(session, {
      integratorOrganizationId: String(formData.get('integratorOrganizationId') ?? ''),
      managerOrganizationId: String(formData.get('managerOrganizationId') ?? ''),
      reason: formData.get('reason') ? String(formData.get('reason')) : undefined,
    });

    revalidatePath('/painel', 'layout');
    return successFormState('Integrador atribuído ao Gestor titular.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function toggleActorStatusAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    const result = await toggleActorStatus(session, {
      organizationId: String(formData.get('organizationId') ?? ''),
    });

    revalidatePath('/painel', 'layout');
    const statusMsg = result.status === 'ACTIVE' ? 'ativada' : 'inativada';
    return successFormState(`Organização ${statusMsg} com sucesso.`);
  } catch (error) {
    return failureFormState(error, formData);
  }
}
