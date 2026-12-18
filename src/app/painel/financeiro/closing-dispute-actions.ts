'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { openClosingDispute } from '@/modules/billing/server/closing-dispute-service';
import { withdrawClosingDispute } from '@/modules/billing/server/closing-dispute-withdraw-service';
import { resolveClosingDispute } from '@/modules/billing/server/closing-dispute-resolution-service';

/** Integrador contesta uma linha do fechamento. Erros voltam como FormState. */
export async function openClosingDisputeAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const rawCode = String(formData.get('reasonCode') ?? '').trim();
    const rawReason = String(formData.get('reason') ?? '').trim();
    await openClosingDispute(session, {
      lineId: String(formData.get('lineId') ?? ''),
      ...(rawCode.length > 0 ? { reasonCode: rawCode } : {}),
      ...(rawReason.length > 0 ? { reason: rawReason } : {}),
    });
    revalidatePath('/painel', 'layout');
    return successFormState('Contestação registrada e enviada para análise.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}

/** Integrador retira contestação aberta antes do corte (G14). */
export async function withdrawClosingDisputeAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    await withdrawClosingDispute(session, {
      disputeId: String(formData.get('disputeId') ?? ''),
    });
    revalidatePath('/painel', 'layout');
    return successFormState('Contestação retirada.');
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
