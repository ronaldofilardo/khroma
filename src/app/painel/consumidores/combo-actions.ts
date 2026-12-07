'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { ValidationError } from '@/server/errors';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { createEquipmentCombo } from '@/modules/contracts/server/equipment-combo-service';
import { replaceComboEquipment } from '@/modules/contracts/server/equipment-replacement-service';

function parseJsonField(formData: FormData, fieldName: string): unknown {
  const value = formData.get(fieldName);
  if (typeof value !== 'string') {
    throw new ValidationError(`Campo obrigatório ausente: ${fieldName}.`);
  }
  try {
    const parsed: unknown = JSON.parse(value);
    return parsed;
  } catch {
    throw new ValidationError(`Formato inválido no campo ${fieldName}.`);
  }
}

export async function createEquipmentComboAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const result = await createEquipmentCombo(session, {
      consumerAccountId: String(formData.get('consumerAccountId') ?? ''),
      name: String(formData.get('name') ?? ''),
      items: parseJsonField(formData, 'items'),
      serviceIds: parseJsonField(formData, 'serviceIds'),
    });

    revalidatePath('/painel', 'layout');
    revalidatePath('/painel/equipamentos');
    revalidatePath('/painel/distribuicao');
    revalidatePath('/painel/estoque');
    const requestSuffix =
      result.requestedCount > 0
        ? ` e ${result.requestedCount} solicitação(ões) de remessa gerada(s)`
        : '';
    return successFormState(
      `Personalização "${result.combo.name}" criada com ${result.members.length} equipamento(s) e ${result.services.length} serviço(s)${requestSuffix}.`,
    );
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function replaceComboEquipmentAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    await replaceComboEquipment(session, {
      consumerAccountId: String(formData.get('consumerAccountId') ?? ''),
      oldItemId: String(formData.get('oldItemId') ?? ''),
      replacement: parseJsonField(formData, 'replacement'),
    });

    revalidatePath('/painel', 'layout');
    return successFormState('Equipamento substituído; a personalização e o histórico foram preservados.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}
