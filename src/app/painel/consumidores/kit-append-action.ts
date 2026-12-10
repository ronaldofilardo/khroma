'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { ValidationError } from '@/server/errors';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { appendToEquipmentKit } from '@/modules/contracts/server/equipment-kit-append-service';
import {
  parseOptionalMarginInput,
  upsertActiveMarginForProducts,
} from '@/modules/billing/server/integrator-margin-upsert-service';

function parseJsonArray(formData: FormData, fieldName: string): unknown {
  const value = formData.get(fieldName);
  if (typeof value !== 'string') {
    throw new ValidationError(`Campo obrigatório ausente: ${fieldName}.`);
  }
  try {
    return JSON.parse(value);
  } catch {
    throw new ValidationError(`Formato inválido no campo ${fieldName}.`);
  }
}

export async function appendToEquipmentKitAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const consumerAccountId = String(formData.get('consumerAccountId') ?? '');
    const kitId = String(formData.get('kitId') ?? '');
    const marginInput = parseOptionalMarginInput(formData);

    const result = await appendToEquipmentKit(session, {
      consumerAccountId,
      kitId,
      items: parseJsonArray(formData, 'items'),
      serviceIds: parseJsonArray(formData, 'serviceIds'),
    });

    if (session.role === 'INTEGRADOR') {
      const productIds = [
        ...result.members.map((member) => member.productId),
        ...result.services.map((service) => service.productId),
      ].filter((id): id is string => typeof id === 'string');
      await upsertActiveMarginForProducts(session, {
        consumerAccountId,
        productIds,
        includeProducts: marginInput.includeProducts,
        marginPercent: marginInput.marginPercent,
      });
    }

    revalidatePath('/painel', 'layout');
    revalidatePath('/painel/equipamentos');
    revalidatePath('/painel/distribuicao');
    revalidatePath('/painel/estoque');
    const requestSuffix =
      result.requestedCount > 0
        ? ` e ${result.requestedCount} solicitação(ões) de remessa gerada(s)`
        : '';
    return successFormState(
      `Adicionado ao kit "${result.kit.name}": ${result.members.length} equipamento(s) e ${result.services.length} serviço(s)${requestSuffix}.`,
    );
  } catch (error) {
    return failureFormState(error, formData);
  }
}
