'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { authenticateRequest } from '@/server/authenticate';
import type { RequestActionState } from '@/app/painel/equipamentos/types';
import {
  createEquipmentRequest,
} from './equipment-request-service';
import { updateEquipmentRequestStatusWithRelease } from './equipment-request-status-service';
import { escalateEquipmentRequestToSuporte } from './equipment-request-escalation-service';
import { formatEquipmentActionError } from './equipment-action-error';

const requestQuantitySchema = z.coerce
  .number()
  .int('Quantidade deve ser um número inteiro.')
  .min(1, 'Quantidade mínima é 1 unidade.')
  .max(100, 'Quantidade máxima é 100 unidades por pedido.');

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
    const parsedQuantity = requestQuantitySchema.safeParse(formData.get('quantity'));
    if (!parsedQuantity.success) {
      return { ok: false, message: parsedQuantity.error.issues[0]?.message ?? 'Quantidade inválida.' };
    }
    const quantity = parsedQuantity.data;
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
    revalidatePath('/painel/consumidores');
    return { ok: true, message: formatSuccessMessage(savedRequest.requestCode, originRequestId, isKit, quantity) };
  } catch (error) {
    return { ok: false, message: formatEquipmentActionError(error, 'Erro ao enviar solicitação.') };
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

    await updateEquipmentRequestStatusWithRelease(session, { requestId, status, responseNotes });
    revalidatePath('/painel/distribuicao');
    revalidatePath('/painel/equipamentos');
    revalidatePath('/painel/consumidores');
    const resolvedMessage = status === 'RECUSADO' ? 'Solicitação recusada com sucesso.' : 'Solicitação cancelada com sucesso.';
    return { ok: true, message: resolvedMessage };
  } catch (error) {
    return { ok: false, message: formatEquipmentActionError(error, 'Erro ao processar solicitação.') };
  }
}
