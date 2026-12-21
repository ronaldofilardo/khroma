'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { authenticateRequest } from '@/server/authenticate';
import type { RequestActionState } from '@/app/painel/equipamentos/types';
import { formatEquipmentActionError } from './equipment-action-error';
import { escalateKitShortageToSuporte } from './kit-escalation-service';

const escalateKitSchema = z.object({
  originRequestId: z.string().uuid('Identificador do kit inválido.'),
  notes: z.string().max(500, 'Observações excedem o limite de 500 caracteres.').optional(),
});

export async function escalateKitShortageAction(
  _prevState: RequestActionState,
  formData: FormData,
): Promise<RequestActionState> {
  try {
    const session = await authenticateRequest();
    const rawNotes = String(formData.get('notes') ?? '').trim();
    const parsed = escalateKitSchema.safeParse({
      originRequestId: String(formData.get('originRequestId') ?? '').trim(),
      notes: rawNotes.length > 0 ? rawNotes : undefined,
    });
    if (!parsed.success) {
      return { ok: false, message: parsed.error.issues[0]?.message ?? 'Dados inválidos para escalonamento.' };
    }
    const result = await escalateKitShortageToSuporte(session, parsed.data);
    revalidatePath('/painel/distribuicao');
    revalidatePath('/painel/equipamentos');
    revalidatePath('/painel/consumidores');
    return {
      ok: true,
      message: `Faltantes encaminhados ao Suporte Central (${result.requestCodes.join(', ')})!`,
    };
  } catch (error) {
    return { ok: false, message: formatEquipmentActionError(error, 'Erro ao solicitar faltantes do kit.') };
  }
}
