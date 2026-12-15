'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { requestServiceFirstBoleto } from '@/modules/billing/server/request-service-first-boleto-service';

/** Solicita boleto da 1ª licença (licença + 1ª parcela de comodato) de um serviço ou de todos os serviços da conta. */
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
