'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import type { RequestActionState } from '@/app/painel/equipamentos/types';
import {
  createEquipmentRequest,
  updateEquipmentRequestStatus,
} from './equipment-request-service';
import { escalateEquipmentRequestToSuporte } from './equipment-request-escalation-service';

function readOptionalString(formData: FormData, key: string): string | undefined {
  const raw = String(formData.get(key) ?? '').trim();
  return raw.length > 0 ? raw : undefined;
}

function formatSuccessMessage(requestCode: string, originRequestId: string | undefined, isKit: boolean, quantity: number): string {
  if (originRequestId) return `Pedido ${requestCode} encaminhado ao Suporte Central com sucesso!`;
  if (isKit) return `Solicitação de kit (${requestCode}) enviada ao Gestor!`;
  return `Pedido ${requestCode} (${quantity} item(ns)) registrado com sucesso!`;
}

export async function createEquipmentRequestAction(
  _prevState: RequestActionState,
  formData: FormData,
): Promise<RequestActionState> {
  try {
    const session = await authenticateRequest();
    const productId = readOptionalString(formData, 'productId') ?? '';
    const quantity = Math.max(1, Number(formData.get('quantity')) || 1);
    const notes = String(formData.get('notes') ?? '');
    const originRequestId = readOptionalString(formData, 'originRequestId');
    const isKit = formData.get('isKit') === 'true';

    if (!productId) return { ok: false, message: 'Selecione um produto de hardware para solicitar.' };

    const savedRequest = originRequestId
      ? await escalateEquipmentRequestToSuporte(session, { originRequestId, productId, quantity, notes })
      : await createEquipmentRequest(session, {
          productId,
          quantity,
          notes,
          isKit,
          kitCamerasCount: Number(formData.get('kitCamerasCount')) || undefined,
          kitCameraProductId: readOptionalString(formData, 'kitCameraProductId'),
          consumerAccountId: readOptionalString(formData, 'consumerAccountId'),
        });
    revalidatePath('/painel/equipamentos');
    revalidatePath('/painel/distribuicao');
    revalidatePath('/painel/estoque');
    return { ok: true, message: formatSuccessMessage(savedRequest.requestCode, originRequestId, isKit, quantity) };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : 'Erro ao enviar solicitação.' };
  }
}

export async function resolveEquipmentRequestAction(
  _prevState: RequestActionState,
  formData: FormData,
): Promise<RequestActionState> {
  try {
    const session = await authenticateRequest();
    const requestId = String(formData.get('requestId') ?? '');
    const status = String(formData.get('status') ?? '');
    const responseNotes = String(formData.get('responseNotes') ?? '');

    if (!requestId) return { ok: false, message: 'Identificador do pedido inválido.' };
    if (status !== 'RECUSADO' && status !== 'CANCELADO') {
      return { ok: false, message: 'Atendimento só pode ser concluído via despacho físico de equipamentos.' };
    }

    await updateEquipmentRequestStatus(session, { requestId, status, responseNotes });
    revalidatePath('/painel/distribuicao');
    revalidatePath('/painel/estoque');
    revalidatePath('/painel/equipamentos');
    return { ok: true, message: `Solicitação atualizada para ${status}.` };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : 'Erro ao processar solicitação.' };
  }
}
