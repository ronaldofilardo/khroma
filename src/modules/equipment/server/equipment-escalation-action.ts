'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import type { RequestActionState } from '@/app/painel/equipamentos/types';
import { escalateMissingRequestsToSuporte } from './equipment-request-batch-escalation-service';

export async function escalateMissingRequestsAction(
  _prevState: RequestActionState,
  formData: FormData,
): Promise<RequestActionState> {
  try {
    const session = await authenticateRequest();
    const rawEntries = String(formData.get('entriesJson') ?? '[]');
    const entries: unknown = JSON.parse(rawEntries);
    const result = await escalateMissingRequestsToSuporte(session, { entries });

    revalidatePath('/painel/distribuicao');
    revalidatePath('/painel/estoque');
    revalidatePath('/painel/equipamentos');
    return {
      ok: true,
      message: `${result.escalatedCount} pedido(s) (${result.totalUnits} un) encaminhado(s) ao Suporte Central!`,
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : 'Erro ao encaminhar faltantes ao Suporte.',
    };
  }
}
