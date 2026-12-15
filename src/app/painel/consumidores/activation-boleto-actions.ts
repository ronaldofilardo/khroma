'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { generateFirstBoleto } from '@/modules/billing/server/first-boleto-generation-service';
import { requestServiceFirstBoleto } from '@/modules/billing/server/request-service-first-boleto-service';

/** Gera o 1º boleto da 1ª licença (único ou separado: equipamentos × serviços). */
export async function generateFirstBoletoAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const consumerAccountId = String(formData.get('consumerAccountId') ?? '').trim();
    if (consumerAccountId.length === 0) {
      return failureFormState(new Error('Conta de cliente não informada.'), formData);
    }
    const split = String(formData.get('split') ?? '') === '1';

    const result = await generateFirstBoleto(session, { consumerAccountId, split });
    revalidatePath('/painel', 'layout');
    revalidatePath('/painel/consumidores');

    const message =
      result.charges.length > 1
        ? `${result.charges.length} boletos gerados (equipamentos e serviços). Aguarde o envio pelo SUPORTE.`
        : 'Boleto da 1ª licença gerado. Aguarde o envio pelo SUPORTE.';
    return successFormState(message);
  } catch (error) {
    return failureFormState(error, formData);
  }
}

/** Solicita boleto da 1ª licença de um serviço específico ou de todos os serviços da conta. */
export async function requestServiceFirstBoletoAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const consumerAccountId = String(formData.get('consumerAccountId') ?? '').trim() || undefined;
    const itemId = String(formData.get('itemId') ?? '').trim();
    const contractItemIds = itemId.length > 0 ? [itemId] : undefined;

    const result = await requestServiceFirstBoleto(session, { consumerAccountId, contractItemIds });
    revalidatePath('/painel', 'layout');
    revalidatePath('/painel/consumidores');

    return successFormState(
      `Solicitação de boleto da 1ª licença registrada (${result.serviceCount} serviço(s)). Aguarde o envio pelo SUPORTE.`,
    );
  } catch (error) {
    return failureFormState(error, formData);
  }
}
