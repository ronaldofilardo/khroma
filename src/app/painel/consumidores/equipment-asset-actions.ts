'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { assignHardwareSerialToItem } from '@/modules/contracts/server/assign-hardware-serial-service';
import { requestEquipmentForAsset } from '@/modules/equipment/server/equipment-request-from-asset-service';
import { requestEquipmentForAssetsBatch } from '@/modules/equipment/server/equipment-request-batch-from-assets-service';
import { cancelOwnEquipmentRequest } from '@/modules/equipment/server/equipment-request-cancel-service';

export async function assignSerialAction(_prevState: FormState, formData: FormData): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const itemId = String(formData.get('itemId') ?? '').trim();
    const serialNumber = String(formData.get('serialNumber') ?? '').trim();
    if (itemId.length === 0 || serialNumber.length === 0) {
      return failureFormState(new Error('Informe o número de série do estoque.'), formData);
    }
    await assignHardwareSerialToItem(session, { itemId, serialNumber });
    revalidatePath('/painel', 'layout');
    revalidatePath('/painel/consumidores');
    return successFormState('Número de série vinculado e baixado do estoque consignado.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function requestShipmentAction(_prevState: FormState, formData: FormData): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const itemId = String(formData.get('itemId') ?? '').trim();
    const notes = String(formData.get('notes') ?? '').trim();
    if (itemId.length === 0) {
      return failureFormState(new Error('Ativo não informado.'), formData);
    }
    await requestEquipmentForAsset(session, { itemId, notes: notes.length > 0 ? notes : undefined });
    revalidatePath('/painel', 'layout');
    revalidatePath('/painel/consumidores');
    return successFormState('Solicitação de remessa registrada e vinculada ao ativo.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function cancelRequestAction(_prevState: FormState, formData: FormData): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const requestId = String(formData.get('requestId') ?? '').trim();
    if (requestId.length === 0) {
      return failureFormState(new Error('Solicitação não informada.'), formData);
    }
    await cancelOwnEquipmentRequest(session, { requestId });
    revalidatePath('/painel', 'layout');
    revalidatePath('/painel/consumidores');
    return successFormState('Solicitação de remessa cancelada.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function requestKitShipmentBatchAction(_prevState: FormState, formData: FormData): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const rawIds = String(formData.get('itemIdsJson') ?? '[]');
    const parsedIds: unknown = JSON.parse(rawIds);
    if (!Array.isArray(parsedIds) || !parsedIds.every((entry) => typeof entry === 'string')) {
      return failureFormState(new Error('Lista de equipamentos inválida.'), formData);
    }
    const notes = String(formData.get('notes') ?? '').trim();
    const result = await requestEquipmentForAssetsBatch(session, {
      itemIds: parsedIds,
      notes: notes.length > 0 ? notes : undefined,
    });
    revalidatePath('/painel', 'layout');
    revalidatePath('/painel/consumidores');
    revalidatePath('/painel/equipamentos');
    revalidatePath('/painel/distribuicao');
    return successFormState(`${result.count} solicitação(ões) de remessa enviada(s).`);
  } catch (error) {
    return failureFormState(error, formData);
  }
}
