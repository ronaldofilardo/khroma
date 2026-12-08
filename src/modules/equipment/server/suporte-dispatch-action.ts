'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import type { RequestActionState } from '@/app/painel/equipamentos/types';
import { fulfillSuporteEquipmentRequest } from './equipment-suporte-dispatch-service';

function parseSerialList(raw: FormDataEntryValue | null): string[] {
  if (typeof raw !== 'string') return [];
  return raw.split(',').map((serial) => serial.trim()).filter(Boolean);
}

export async function fulfillSuporteRequestAction(
  _prevState: RequestActionState,
  formData: FormData,
): Promise<RequestActionState> {
  try {
    const session = await authenticateRequest();
    const requestId = String(formData.get('requestId') ?? '').trim();
    const serialNumbers = parseSerialList(formData.get('serialNumbers'));

    if (!requestId) return { ok: false, message: 'Solicitação inválida.' };
    if (serialNumbers.length === 0) return { ok: false, message: 'Selecione ao menos um número de série.' };

    const result = await fulfillSuporteEquipmentRequest(session, { requestId, serialNumbers });
    revalidatePath('/painel/estoque');
    revalidatePath('/painel/distribuicao');
    revalidatePath('/painel/equipamentos');

    const destLabel = result.toStatus === 'EM_TRANSITO_GESTOR' ? 'Gestor Distribuidor' : 'Integrador';
    const partialSuffix = result.isPartial ? ` Saldo restante: ${result.remainingQuantity} un.` : '';
    return { ok: true, message: `${result.count} equipamento(s) despachado(s) para ${destLabel}.${partialSuffix}` };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : 'Erro ao atender solicitação no Suporte.' };
  }
}
