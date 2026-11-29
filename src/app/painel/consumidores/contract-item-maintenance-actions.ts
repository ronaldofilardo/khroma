'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { updateContractItem } from '@/modules/contracts/server/contract-item-update-service';
import { deleteContractItem } from '@/modules/contracts/server/contract-item-delete-service';

/**
 * Server Actions de edição e remoção de ativos (Sprint D).
 * Mesmo contrato de F6: falha vira `FormState` amigável com valores
 * preservados; sucesso limpa o formulário (F10).
 */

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
