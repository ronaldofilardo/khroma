'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { syncIntegratorAsaasCharges } from '@/modules/billing/server/integrator-asaas-sync-service';

export async function syncAllIntegratorAsaasAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    void formData;
    const session = await authenticateRequest();
    const summary = await syncIntegratorAsaasCharges(session);
    revalidatePath('/painel/financeiro');
    if (summary.partial) {
      return successFormState(
        `Sincronização parcial (${summary.checked} conferida(s), ${summary.updated} atualizada(s)): o tempo limite foi atingido. Clique em Atualizar status novamente para concluir.`,
      );
    }
    return successFormState(`Revisão concluída: ${summary.checked} conferida(s), ${summary.updated} atualizada(s).`);
  } catch (error) {
    return failureFormState(error);
  }
}
