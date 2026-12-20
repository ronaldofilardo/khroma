'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { runManualAccessStateSync } from '@/modules/billing/server/access-state-manual-sync-service';

export async function syncAccessStateManualAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    void formData;
    const session = await authenticateRequest();
    const summary = await runManualAccessStateSync(session);
    revalidatePath('/painel', 'layout');
    if (summary.failed > 0) {
      return {
        ok: false,
        message: `Verificação parcial: ${summary.processed} organização(ões) atualizada(s), ${summary.failed} falha(s).`,
      };
    }
    return successFormState(
      `Verificação concluída: ${summary.processed} organização(ões) verificada(s).`,
    );
  } catch (error) {
    return failureFormState(error);
  }
}
