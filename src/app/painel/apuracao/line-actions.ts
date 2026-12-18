'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { validateDistributionLineInvoice } from '@/modules/distribution/server/distribution-line-invoice-service';
import { markDistributionLinePaid } from '@/modules/distribution/server/distribution-line-payment-service';

export async function validateDistributionLineInvoiceAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    await validateDistributionLineInvoice(session, {
      lineId: String(formData.get('lineId') ?? ''),
      invoiceNumber: String(formData.get('invoiceNumber') ?? ''),
    });
    revalidatePath('/painel', 'layout');
    return successFormState('Nota Fiscal validada para a linha.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function markDistributionLinePaidAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    await markDistributionLinePaid(session, {
      lineId: String(formData.get('lineId') ?? ''),
    });
    revalidatePath('/painel', 'layout');
    return successFormState('Linha marcada como paga.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}
