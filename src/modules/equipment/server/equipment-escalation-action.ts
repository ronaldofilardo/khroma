'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import type { RequestActionState } from '@/app/painel/equipamentos/types';
import { formatEquipmentActionError, safeParseJsonArray } from './equipment-action-error';
import { escalateMissingRequestsToSuporte } from './equipment-request-batch-escalation-service';

export async function escalateMissingRequestsAction(
  _prevState: RequestActionState,
  formData: FormData,
): Promise<RequestActionState> {
  try {
    const session = await authenticateRequest();
    const rawEntries = String(formData.get('entriesJson') ?? '[]');
    const entries = safeParseJsonArray(rawEntries, 'Payload de encaminhamento inválido.');
    const result = await escalateMissingRequestsToSuporte(session, { entries });

    revalidatePath('/painel/distribuicao');
    revalidatePath('/painel/equipamentos');
    revalidatePath('/painel/consumidores');
    return {
      ok: true,
      message: `${result.escalatedCount} pedido(s) (${result.totalUnits} un) encaminhado(s) ao Suporte Central!`,
    };
  } catch (error) {
    return {
      ok: false,
      message: formatEquipmentActionError(error, 'Erro ao encaminhar faltantes ao Suporte.'),
    };
  }
}
