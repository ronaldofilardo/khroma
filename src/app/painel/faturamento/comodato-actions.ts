'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { sendComodatoBoleto } from '@/modules/billing/server/comodato-boleto-send-service';
import { confirmComodatoPayment } from '@/modules/billing/server/comodato-payment-confirm-service';
import { emitAndSendComodatoBoletoForRequest } from '@/modules/billing/server/comodato-request-boleto-service';

export async function sendComodatoBoletoAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const reference = String(formData.get('reference') ?? '').trim();
    const serialNumbers = formData.getAll('serialNumbers').map((entry) => String(entry).trim()).filter(Boolean);
    const result = await sendComodatoBoleto(session, {
      installmentId: String(formData.get('installmentId') ?? ''),
      dueDate: String(formData.get('dueDate') ?? ''),
      reference: reference === '' ? undefined : reference,
      serialNumbers: serialNumbers.length > 0 ? serialNumbers : undefined,
    });
    revalidatePath('/painel', 'layout');
    const snSuffix = result.reservedSerials.length > 0 ? ` · S/N reservado: ${result.reservedSerials.join(', ')}` : '';
    return successFormState(
      `Boleto do equipamento enviado (vencimento ${result.dueDate.toLocaleDateString('pt-BR')})${snSuffix}.`,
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
    return successFormState('1ª parcela do comodato confirmada! Equipamento liberado para despacho.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function emitAndSendComodatoBoletoForRequestAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const reference = String(formData.get('reference') ?? '').trim();
    const serialNumbers = formData.getAll('serialNumbers').map((entry) => String(entry).trim()).filter(Boolean);
    const result = await emitAndSendComodatoBoletoForRequest(session, {
      requestId: String(formData.get('requestId') ?? ''),
      dueDate: String(formData.get('dueDate') ?? ''),
      reference: reference === '' ? undefined : reference,
      serialNumbers: serialNumbers.length > 0 ? serialNumbers : undefined,
    });
    revalidatePath('/painel', 'layout');
    const snSuffix = result.reservedSerials.length > 0 ? ` · S/N reservado: ${result.reservedSerials.join(', ')}` : '';
    return successFormState(
      `Boleto da 1ª parcela enviado ao integrador (venc. ${result.dueDate.toLocaleDateString('pt-BR')})${snSuffix}.`,
    );
  } catch (error) {
    return failureFormState(error, formData);
  }
}
