'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { authenticateRequest } from '@/server/authenticate';
import type { CustodyActionState } from '@/app/painel/distribuicao/types';
import { formatEquipmentActionError, safeParseJsonArray } from './equipment-action-error';
import { dispatchKitGroupFromGestor } from './equipment-gestor-batch-fulfill-service';

const entrySchema = z.object({
  requestId: z.string().uuid('Solicitação inválida.'),
  serialNumbers: z.array(z.string().trim().min(1)).min(1),
});

const batchEntriesSchema = z.array(entrySchema).min(1, 'Selecione ao menos um equipamento.');

export async function dispatchKitGroupFromGestorAction(
  _prevState: CustodyActionState,
  formData: FormData,
): Promise<CustodyActionState> {
  try {
    const session = await authenticateRequest();
    const integratorOrgId = String(formData.get('integratorOrgId') ?? '').trim();
    const transportInvoiceNumber = (formData.get('transportInvoiceNumber') as string)?.trim() || null;
    const rawEntries = String(formData.get('entriesJson') ?? '[]');
    if (!integratorOrgId) return { ok: false, message: 'Selecione um integrador da sua carteira regional.' };

    const parsedJson = safeParseJsonArray(rawEntries, 'Lista de pedidos do kit inválida.');
    const parsedEntries = batchEntriesSchema.safeParse(parsedJson);
    if (!parsedEntries.success) {
      return { ok: false, message: parsedEntries.error.issues[0]?.message ?? 'Dados inválidos para despacho.' };
    }

    const result = await dispatchKitGroupFromGestor(session, {
      integratorOrgId,
      entries: parsedEntries.data,
      transportInvoiceNumber,
    });
    revalidatePath('/painel/distribuicao');
    revalidatePath('/painel/equipamentos');
    revalidatePath('/painel/consumidores');
    return {
      ok: true,
      message: `Kit atendido: ${result.totalUnits} equipamento(s) em ${result.requestCount} pedido(s) despachado(s).`,
    };
  } catch (error) {
    return { ok: false, message: formatEquipmentActionError(error, 'Erro ao despachar kit completo.') };
  }
}
