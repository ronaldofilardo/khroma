'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { reportComodatoPayment } from '@/modules/billing/server/comodato-payment-report-service';

export async function reportComodatoPaymentAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    await reportComodatoPayment(session, {
      installmentId: String(formData.get('installmentId') ?? ''),
    });
    revalidatePath('/painel', 'layout');
    return successFormState('Pagamento informado! O SUPORTE confirmará para liberar o equipamento.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}
