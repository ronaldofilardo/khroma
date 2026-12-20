'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { createConsumerAccount } from '@/modules/contracts/server/consumer-account-create-service';
import { updateConsumerAccount } from '@/modules/contracts/server/consumer-account-update-service';

function readOptional(formData: FormData, key: string): string | undefined {
  const val = formData.get(key);
  return val && String(val).trim() !== '' ? String(val).trim() : undefined;
}

function extractConsumerProfileFields(formData: FormData) {
  return {
    name: String(formData.get('name') ?? ''),
    kind: String(formData.get('kind') ?? ''),
    document: readOptional(formData, 'document'),
    cep: readOptional(formData, 'cep'),
    addressNumber: readOptional(formData, 'addressNumber'),
    phone: readOptional(formData, 'phone'),
    email: readOptional(formData, 'email'),
    responsibleName: readOptional(formData, 'responsibleName'),
    responsibleCpf: readOptional(formData, 'responsibleCpf'),
    responsibleEmail: readOptional(formData, 'responsibleEmail'),
    responsiblePhone: readOptional(formData, 'responsiblePhone'),
    responsibleRole: readOptional(formData, 'responsibleRole'),
  };
}

export async function createConsumerAccountAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    await createConsumerAccount(session, {
      ...extractConsumerProfileFields(formData),
      dueDay: String(formData.get('dueDay') ?? ''),
      leadId: readOptional(formData, 'leadId'),
      productId: readOptional(formData, 'productId'),
      serialNumber: readOptional(formData, 'serialNumber'),
      productDescription: readOptional(formData, 'productDescription'),
    });
    revalidatePath('/painel', 'layout');
    revalidatePath('/painel/meus-leads');
    revalidatePath('/painel/consumidores');
    return successFormState('Cliente cadastrado com sucesso.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function updateConsumerAccountAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const updated = await updateConsumerAccount(session, {
      accountId: String(formData.get('accountId') ?? ''),
      ...extractConsumerProfileFields(formData),
    });
    revalidatePath('/painel', 'layout');
    revalidatePath('/painel/consumidores');
    revalidatePath(`/painel/consumidores/${updated.id}`);
    revalidatePath('/painel/financeiro');
    return successFormState('Dados do cliente atualizados com sucesso.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}
