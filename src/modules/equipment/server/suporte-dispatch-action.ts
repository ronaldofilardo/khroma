'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import type { RequestActionState } from '@/app/painel/equipamentos/types';
import {
  parseBatchDispatchFormData,
  parseSingleDispatchFormData,
} from '../equipment-dispatch-schemas';
import { fulfillSuporteEquipmentRequest } from './equipment-suporte-dispatch-service';
import { fulfillSuporteRequestsBatch } from './equipment-suporte-batch-dispatch-service';
import { formatEquipmentActionError } from './equipment-action-error';

function revalidateDispatchPaths() {
  revalidatePath('/painel/distribuicao');
  revalidatePath('/painel/equipamentos');
  revalidatePath('/painel/consumidores');
}

export async function fulfillSuporteRequestAction(
  _prevState: RequestActionState,
  formData: FormData,
): Promise<RequestActionState> {
  try {
    const session = await authenticateRequest();
    const input = parseSingleDispatchFormData(formData);
    const result = await fulfillSuporteEquipmentRequest(session, input);
    revalidateDispatchPaths();

    const destLabel = result.toStatus === 'EM_TRANSITO_GESTOR' ? 'Gestor Distribuidor' : 'Integrador';
    const partialSuffix = result.isPartial ? ` Saldo restante: ${result.remainingQuantity} un.` : '';
    return { ok: true, message: `${result.count} equipamento(s) despachado(s) para ${destLabel}.${partialSuffix}` };
  } catch (error) {
    return { ok: false, message: formatEquipmentActionError(error, 'Erro ao atender solicitação no Suporte.') };
  }
}

export async function fulfillSuporteRequestsBatchAction(
  _prevState: RequestActionState,
  formData: FormData,
): Promise<RequestActionState> {
  try {
    const session = await authenticateRequest();
    const { entries, transportInvoiceNumber } = parseBatchDispatchFormData(formData);
    const outcome = await fulfillSuporteRequestsBatch(session, entries, transportInvoiceNumber);
    revalidateDispatchPaths();

    const totalUnits = outcome.succeeded.reduce((sum, entry) => sum + entry.count, 0);
    if (outcome.succeeded.length === 0) {
      const reasons = outcome.failed.map((entry) => entry.reason).join(' | ');
      return { ok: false, message: `Nenhum pedido foi despachado: ${reasons}` };
    }
    if (outcome.failed.length > 0) {
      const reasons = outcome.failed.map((entry) => entry.reason).join(' | ');
      return {
        ok: false,
        message: `Lote parcial: ${outcome.succeeded.length} pedido(s) (${totalUnits} un.) despachado(s), mas ${outcome.failed.length} falharam: ${reasons}`,
      };
    }
    return {
      ok: true,
      message: `Lote processado: ${outcome.succeeded.length} pedido(s) / ${totalUnits} equipamento(s) despachado(s).`,
    };
  } catch (error) {
    return { ok: false, message: formatEquipmentActionError(error, 'Erro ao despachar lote no Suporte.') };
  }
}
