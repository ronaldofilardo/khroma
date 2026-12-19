'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { confirmActivationPayment } from '@/modules/billing/server/confirm-activation-payment-service';
import { sendActivationBoleto } from '@/modules/billing/server/send-activation-boleto-service';
import { getEquipmentsByConsumer } from '@/modules/billing/server/equipment-activation-read-service';

export async function confirmActivationPaymentAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    const locationBypassReason = String(formData.get('locationBypassReason') ?? '').trim();
    const result = await confirmActivationPayment(session, {
      chargeId: String(formData.get('chargeId') ?? ''),
      reason: String(formData.get('reason') ?? ''),
      ...(locationBypassReason.length > 0 ? { locationBypassReason } : {}),
    });

    revalidatePath('/painel', 'layout');
    const summary =
      result.pendingLocationCount > 0
        ? `Pagamento confirmado. ${result.activatedCount} item(ns) ativado(s) e ${result.pendingLocationCount} aguardando check-in de geolocalização.`
        : `Pagamento de ativação confirmado. ${result.activatedCount} item(ns) ativado(s).`;
    return successFormState(summary);
  } catch (error) {
    return failureFormState(error, formData);
  }
}

/** Etapa 2 do fluxo manual: o SUPORTE envia o boleto e define o vencimento. */
export async function sendActivationBoletoAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const reference = String(formData.get('reference') ?? '').trim();

    const result = await sendActivationBoleto(session, {
      chargeId: String(formData.get('chargeId') ?? ''),
      dueDate: String(formData.get('dueDate') ?? ''),
      reference: reference.length > 0 ? reference : undefined,
    });

    revalidatePath('/painel', 'layout');
    const vencimento = result.dueDate.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
    return successFormState(`Boleto enviado com vencimento em ${vencimento}.`);
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function getConsumerEquipmentsAction(consumerAccountId: string) {
  const session = await authenticateRequest();
  return getEquipmentsByConsumer(session, consumerAccountId);
}
