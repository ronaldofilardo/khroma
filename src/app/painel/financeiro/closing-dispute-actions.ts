'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { openClosingDispute } from '@/modules/billing/server/closing-dispute-service';
import { resolveClosingDispute } from '@/modules/billing/server/closing-dispute-resolution-service';

/** Integrador contesta uma linha do fechamento. Erros voltam como FormState. */
export async function openClosingDisputeAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    await openClosingDispute(session, {
      lineId: String(formData.get('lineId') ?? ''),
      reason: String(formData.get('reason') ?? ''),
    });
    revalidatePath('/painel', 'layout');
    return successFormState('Contestação enviada ao seu gestor.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}

/** Gestor confirma ou cancela a linha contestada. */
export async function resolveClosingDisputeAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    await resolveClosingDispute(session, {
      disputeId: String(formData.get('disputeId') ?? ''),
      decision: String(formData.get('decision') ?? ''),
      note: String(formData.get('note') ?? ''),
    });
    revalidatePath('/painel', 'layout');
    return successFormState('Contestação resolvida.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}
