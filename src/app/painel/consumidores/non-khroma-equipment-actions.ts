'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { requestNonKhromaEquipment } from '@/modules/contracts/server/non-khroma-equipment-request-service';

/**
 * Server Action de pedido de equipamento Não Khroma (Sprint D).
 * Envia ao SUPORTE para homologação e precificação; mesmo contrato de F6
 * com `FormState` amigável e `revalidatePath('/painel', 'layout')` (F10).
 */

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
