'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import {
  createConsumerAccount,
  createContractItem,
  deleteContractItem,
  requestNonKhromaEquipment,
  setAssetStatus,
  updateContractItem,
  updateDueDay,
} from '@/modules/contracts/server/contracts-service';

/**
 * Server Actions do painel do Integrador (Sprints C e D).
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

export async function createContractItemAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    const rawStatus = formData.get('status');
    const status = rawStatus === 'LIGADO' ? 'LIGADO' : 'DESLIGADO';
    const serialNumber = formData.get('serialNumber')
      ? String(formData.get('serialNumber')).trim()
      : undefined;
    const parentItemId = formData.get('parentItemId')
      ? String(formData.get('parentItemId')).trim()
      : undefined;
    const serviceIds = formData
      .getAll('serviceIds')
      .map(String)
      .filter((id) => id.length > 0);

    await createContractItem(session, {
      consumerAccountId: String(formData.get('consumerAccountId') ?? ''),
      productId: String(formData.get('productId') ?? ''),
      description: String(formData.get('description') ?? ''),
      serialNumber,
      status,
      serviceIds: serviceIds.length > 0 ? serviceIds : undefined,
      parentItemId,
    });

    revalidatePath('/painel', 'layout');
    return successFormState(
      status === 'LIGADO'
        ? 'Ativo vinculado e ATIVADO (entra na apuração de licença).'
        : 'Ativo vinculado à conta (DESLIGADO — não cobrado).',
    );
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function setAssetStatusAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    const status = String(formData.get('status') ?? '');
    await setAssetStatus(session, {
      itemId: String(formData.get('itemId') ?? ''),
      status,
    });

    revalidatePath('/painel', 'layout');
    return successFormState(
      status === 'LIGADO'
        ? 'Licença ligada: o item entra no faturamento e é liberado para uso.'
        : 'Licença desligada: o item não é cobrado nem liberado.',
    );
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function requestNonKhromaEquipmentAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    const result = await requestNonKhromaEquipment(session, {
      consumerAccountId: String(formData.get('consumerAccountId') ?? ''),
      name: String(formData.get('name') ?? ''),
      manufacturer: String(formData.get('manufacturer') ?? ''),
      suggestedCode: formData.get('suggestedCode')
        ? String(formData.get('suggestedCode'))
        : undefined,
      serialNumber: formData.get('serialNumber')
        ? String(formData.get('serialNumber')).trim()
        : undefined,
      serviceId: formData.get('serviceId') ? String(formData.get('serviceId')) : undefined,
      description: formData.get('description') ? String(formData.get('description')) : undefined,
      installationLocation: String(formData.get('installationLocation') ?? ''),
    });

    revalidatePath('/painel', 'layout');
    revalidatePath('/painel/consumidores');
    return successFormState(
      `Equipamento "${result.product.name}" enviado com sucesso ao SUPORTE para homologação e precificação.`,
    );
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function updateContractItemAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    const serialNumber = formData.get('serialNumber')
      ? String(formData.get('serialNumber')).trim()
      : undefined;

    await updateContractItem(session, {
      itemId: String(formData.get('itemId') ?? ''),
      description: String(formData.get('description') ?? ''),
      serialNumber,
    });

    revalidatePath('/painel', 'layout');
    revalidatePath('/painel/consumidores');
    return successFormState('Ativo atualizado com sucesso.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function deleteContractItemAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    const result = await deleteContractItem(session, {
      itemId: String(formData.get('itemId') ?? ''),
    });

    revalidatePath('/painel', 'layout');
    revalidatePath('/painel/consumidores');
    return successFormState(
      result.removedChildCount > 0
        ? `Ativo e seus ${result.removedChildCount} serviço(s) acoplado(s) foram removidos com sucesso.`
        : 'Ativo removido com sucesso.',
    );
  } catch (error) {
    return failureFormState(error, formData);
  }
}
