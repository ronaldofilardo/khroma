'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { requestNonKhromaEquipment } from '@/modules/contracts/server/non-khroma-equipment-request-service';
import {
  parseOptionalMarginInput,
  upsertActiveMarginForProducts,
} from '@/modules/billing/server/integrator-margin-upsert-service';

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

    const consumerAccountId = String(formData.get('consumerAccountId') ?? '');
    const marginInput = parseOptionalMarginInput(formData);
    const result = await requestNonKhromaEquipment(session, {
      consumerAccountId,
      name: String(formData.get('name') ?? ''),
      manufacturer: String(formData.get('manufacturer') ?? ''),
      serialNumber: String(formData.get('serialNumber') ?? '').trim(),
      serviceIds,
      technicalRequirementConfirmed: formData.get('technicalRequirementConfirmed') === 'true',
      installationLocation: String(formData.get('installationLocation') ?? ''),
      contractTermMonths: formData.get('contractTermMonths') ?? undefined,
    });

    if (session.role === 'INTEGRADOR') {
      await upsertActiveMarginForProducts(session, {
        consumerAccountId,
        productIds: serviceIds,
        includeProducts: marginInput.includeProducts,
        marginPercent: marginInput.marginPercent,
      });
    }

    revalidatePath('/painel', 'layout');
    revalidatePath('/painel/consumidores');
    return successFormState(
      `Equipamento "${result.equipmentName}" e ${result.serviceCount} serviço(s) vinculados com sucesso. Ative as licenças quando desejar.`,
    );
  } catch (error) {
    return failureFormState(error, formData);
  }
}
