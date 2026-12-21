'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { createContractItem } from '@/modules/contracts/server/contract-item-create-service';
import { activateCreatedAssetBundle } from '@/modules/contracts/server/contract-item-immediate-activation';
import { setAssetStatus } from '@/modules/contracts/server/contract-item-status-service';
import {
  parseOptionalMarginInput,
  upsertActiveMarginForProducts,
} from '@/modules/billing/server/integrator-margin-upsert-service';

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

    const consumerAccountId = String(formData.get('consumerAccountId') ?? '');
    const productId = String(formData.get('productId') ?? '');
    const activateImmediately = formData.get('activateImmediately') === 'true';
    const marginInput = parseOptionalMarginInput(formData);

    const created = await createContractItem(session, {
      consumerAccountId,
      productId,
      description: String(formData.get('description') ?? ''),
      serialNumber,
      serviceIds: serviceIds.length > 0 ? serviceIds : undefined,
      parentItemId,
      contractTermMonths: formData.get('contractTermMonths') ?? undefined,
    });

    if (session.role === 'INTEGRADOR') {
      await upsertActiveMarginForProducts(session, {
        consumerAccountId,
        productIds: [productId, ...serviceIds],
        includeProducts: marginInput.includeProducts,
        marginPercent: marginInput.marginPercent,
      });
    }

    if (activateImmediately) {
      await activateCreatedAssetBundle(session, { consumerAccountId, assetId: created.id });
    }

    revalidatePath('/painel', 'layout');
    return successFormState(
      activateImmediately
        ? 'Ativo vinculado e 1ª licença solicitada! O SUPORTE envia o boleto e a ativação ocorre após a confirmação.'
        : 'Ativo vinculado à conta (DESLIGADO — não cobrado). Use "Ativar Licença" na lista para solicitar a 1ª licença.',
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
    const result = await setAssetStatus(session, {
      itemId: String(formData.get('itemId') ?? ''),
      status,
    });

    revalidatePath('/painel', 'layout');
    if (status !== 'LIGADO') {
      return successFormState('Licença desligada: o item não é cobrado nem liberado.');
    }
    return successFormState(
      result.activationChargeId !== null
        ? 'Solicitação registrada: o SUPORTE envia o boleto e a ativação ocorre após a confirmação do pagamento.'
        : 'Licença ligada: a liberação de uso acontece após a confirmação do pagamento.',
    );
  } catch (error) {
    return failureFormState(error, formData);
  }
}
