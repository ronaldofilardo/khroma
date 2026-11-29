'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { createConsumerAccount } from '@/modules/contracts/server/consumer-account-create-service';
import { updateDueDay } from '@/modules/contracts/server/consumer-account-due-day-service';

/**
 * Server Actions da conta do consumidor (Sprint C).
 * Mesmo contrato de F6: falha vira `FormState` amigável com valores
 * preservados; sucesso limpa o formulário. `revalidatePath('/painel', 'layout')`
 * atualiza a árvore inteira (F10).
 */

export async function createConsumerAccountAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    const getOpt = (key: string) => {
      const val = formData.get(key);
      return val && String(val).trim() !== '' ? String(val).trim() : undefined;
    };

    const document = getOpt('document');
    const productId = getOpt('productId');
    const leadId = getOpt('leadId');
    const serialNumber = getOpt('serialNumber');
    const productDescription = getOpt('productDescription');
    const initialAssetStatus =
      formData.get('initialAssetStatus') === 'LIGADO' ? 'LIGADO' : 'DESLIGADO';

    await createConsumerAccount(session, {
      name: String(formData.get('name') ?? ''),
      kind: String(formData.get('kind') ?? ''),
      dueDay: String(formData.get('dueDay') ?? ''),
      document,
      cep: getOpt('cep'),
      addressNumber: getOpt('addressNumber'),
      phone: getOpt('phone'),
      email: getOpt('email'),
      responsibleName: getOpt('responsibleName'),
      responsibleCpf: getOpt('responsibleCpf'),
      responsibleEmail: getOpt('responsibleEmail'),
      responsiblePhone: getOpt('responsiblePhone'),
      responsibleRole: getOpt('responsibleRole'),
      leadId,
      productId,
      serialNumber,
      productDescription,
      initialAssetStatus,
    });

    revalidatePath('/painel', 'layout');
    revalidatePath('/painel/meus-leads');
    revalidatePath('/painel/consumidores');
    return successFormState('Consumidor final e licenças cadastrados com sucesso.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function updateDueDayAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    await updateDueDay(session, {
      consumerAccountId: String(formData.get('consumerAccountId') ?? ''),
      dueDay: String(formData.get('dueDay') ?? ''),
    });

    revalidatePath('/painel', 'layout');
    return successFormState('Data de vencimento atualizada.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}
