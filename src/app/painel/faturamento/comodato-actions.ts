'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { sendComodatoBoleto } from '@/modules/billing/server/comodato-boleto-send-service';
import { confirmComodatoPayment } from '@/modules/billing/server/comodato-payment-confirm-service';

export async function sendComodatoBoletoAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const reference = String(formData.get('reference') ?? '').trim();
    const result = await sendComodatoBoleto(session, {
      installmentId: String(formData.get('installmentId') ?? ''),
      dueDate: String(formData.get('dueDate') ?? ''),
      reference: reference === '' ? undefined : reference,
    });
    revalidatePath('/painel', 'layout');
    return successFormState(
      `Boleto do equipamento enviado (vencimento ${result.dueDate.toLocaleDateString('pt-BR')}).`,
    );
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function confirmComodatoPaymentAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    await confirmComodatoPayment(session, {
      installmentId: String(formData.get('installmentId') ?? ''),
      reason: String(formData.get('reason') ?? ''),
    });
    revalidatePath('/painel', 'layout');
    return successFormState('Parcela do comodato confirmada com sucesso.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}
