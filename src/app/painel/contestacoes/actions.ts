'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { resolveClosingDisputesBatch } from '@/modules/billing/server/closing-dispute-batch-resolution-service';

/** Resolve em lote as contestações abertas selecionadas de um integrador. */
export async function resolveClosingDisputesBatchAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const disputeIds = formData
      .getAll('disputeIds')
      .map((entry) => String(entry).trim())
      .filter((entry) => entry.length > 0);
    const result = await resolveClosingDisputesBatch(session, {
      disputeIds,
      decision: String(formData.get('decision') ?? ''),
      note: String(formData.get('note') ?? ''),
    });
    revalidatePath('/painel', 'layout');
    return successFormState(`${result.resolvedCount} contestação(ões) resolvida(s) em lote.`);
  } catch (error) {
    return failureFormState(error, formData);
  }
}
