'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { createContractItem } from '@/modules/contracts/server/contract-item-create-service';
import { setAssetStatus } from '@/modules/contracts/server/contract-item-status-service';

/**
 * Server Actions de vínculo e ativação de ativos (Sprint C).
 * Mesmo contrato de F6: falha vira `FormState` amigável com valores
 * preservados; sucesso limpa o formulário (F10).
 */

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
