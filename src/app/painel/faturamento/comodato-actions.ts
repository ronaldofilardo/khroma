'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { sendComodatoBoleto } from '@/modules/billing/server/comodato-boleto-send-service';
import { sendComodatoBoletoBatch } from '@/modules/billing/server/comodato-boleto-batch-send-service';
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

export async function sendComodatoBoletoBatchAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const reference = String(formData.get('reference') ?? '').trim();
    const rawIds = String(formData.get('installmentIdsJson') ?? '[]');
    const installmentIds: unknown = JSON.parse(rawIds);
    const result = await sendComodatoBoletoBatch(session, {
      installmentIds,
      dueDate: String(formData.get('dueDate') ?? ''),
      reference: reference === '' ? undefined : reference,
    });
    revalidatePath('/painel', 'layout');
    return successFormState(
      `Boleto enviado para ${result.count} parcela(s) (vencimento ${result.dueDate.toLocaleDateString('pt-BR')}).`,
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
