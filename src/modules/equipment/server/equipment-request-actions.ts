'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import type { RequestActionState } from '@/app/painel/equipamentos/types';
import {
  createEquipmentRequest,
  updateEquipmentRequestStatus,
} from './equipment-request-service';

export async function createEquipmentRequestAction(
  _prevState: RequestActionState,
  formData: FormData,
): Promise<RequestActionState> {
  try {
    const session = await authenticateRequest();
    const productId = String(formData.get('productId') ?? '');
    const quantity = Math.max(1, Number(formData.get('quantity')) || 1);
    const notes = String(formData.get('notes') ?? '');

    if (!productId) return { ok: false, message: 'Selecione um produto de hardware para solicitar.' };

    await createEquipmentRequest(session, { productId, quantity, notes });
    revalidatePath('/painel/equipamentos');
    revalidatePath('/painel/distribuicao');
    revalidatePath('/painel/estoque');
    return { ok: true, message: `Pedido de ${quantity} totem(s) registrado com sucesso!` };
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
    const status = formData.get('status') as 'ATENDIDO' | 'RECUSADO' | 'CANCELADO';
    const responseNotes = String(formData.get('responseNotes') ?? '');

    if (!requestId || !status) return { ok: false, message: 'Identificador do pedido inválido.' };

    await updateEquipmentRequestStatus(session, { requestId, status, responseNotes });
    revalidatePath('/painel/distribuicao');
    revalidatePath('/painel/estoque');
    revalidatePath('/painel/equipamentos');
    return { ok: true, message: `Solicitação atualizada para ${status}.` };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : 'Erro ao processar solicitação.' };
  }
}
