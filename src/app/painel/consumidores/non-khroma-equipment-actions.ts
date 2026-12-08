'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { requestNonKhromaEquipment } from '@/modules/contracts/server/non-khroma-equipment-request-service';

/**
 * Server Action de vínculo imediato de equipamento Não Khroma (sem comodato)
 * com múltiplos serviços Khroma e confirmação técnica mínima.
 */

export async function requestNonKhromaEquipmentAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const serviceIds = formData
      .getAll('serviceIds')
      .map(String)
      .filter((id) => id.length > 0);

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
      serviceIds,
      technicalRequirementConfirmed: formData.get('technicalRequirementConfirmed') === 'true',
      description: formData.get('description') ? String(formData.get('description')) : undefined,
      installationLocation: String(formData.get('installationLocation') ?? ''),
    });

    revalidatePath('/painel', 'layout');
    revalidatePath('/painel/consumidores');
    return successFormState(
      `Equipamento "${result.product.name}" e ${result.serviceCount} serviço(s) vinculados com sucesso. Ative as licenças quando desejar.`,
    );
  } catch (error) {
    return failureFormState(error, formData);
  }
}
