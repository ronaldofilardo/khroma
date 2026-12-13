'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import {
  settleClosingReport,
  settleComplementCharge,
} from '@/modules/billing/server/closing-settlement-service';

export async function settleClosingReportAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    await settleClosingReport(session, { id: String(formData.get('reportId') ?? '') });
    revalidatePath('/painel', 'layout');
    return successFormState('Fechamento marcado como quitado.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function settleComplementChargeAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    await settleComplementCharge(session, { id: String(formData.get('complementId') ?? '') });
    revalidatePath('/painel', 'layout');
    return successFormState('Cobrança complementar quitada.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}
