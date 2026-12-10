'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { ValidationError } from '@/server/errors';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { createEquipmentKit } from '@/modules/contracts/server/equipment-kit-service';
import { replaceKitEquipment } from '@/modules/contracts/server/equipment-replacement-service';
import {
  parseOptionalMarginInput,
  upsertActiveMarginForProducts,
} from '@/modules/billing/server/integrator-margin-upsert-service';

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

export async function createEquipmentKitAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const consumerAccountId = String(formData.get('consumerAccountId') ?? '');
    const marginInput = parseOptionalMarginInput(formData);
    const result = await createEquipmentKit(session, {
      consumerAccountId,
      name: String(formData.get('name') ?? ''),
      items: parseJsonField(formData, 'items'),
      serviceIds: parseJsonField(formData, 'serviceIds'),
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
      `Kit "${result.kit.name}" criado com ${result.members.length} equipamento(s) e ${result.services.length} serviço(s)${requestSuffix}.`,
    );
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function replaceKitEquipmentAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const consumerAccountId = String(formData.get('consumerAccountId') ?? '');
    const replacement = await replaceKitEquipment(session, {
      consumerAccountId,
      oldItemId: String(formData.get('oldItemId') ?? ''),
      replacement: parseJsonField(formData, 'replacement'),
    });

    const marginProductIds = [
      ...(replacement.productId ? [replacement.productId] : []),
      ...replacement.migratedServices.map((srv) => srv.productId),
    ];
    if (session.role === 'INTEGRADOR' && marginProductIds.length > 0) {
      await upsertActiveMarginForProducts(session, {
        consumerAccountId,
        productIds: marginProductIds,
        includeProducts: false,
        onlyIfAlreadyLocked: true,
      });
    }

    revalidatePath('/painel', 'layout');
    return successFormState('Equipamento substituído; o kit e o histórico foram preservados.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}
