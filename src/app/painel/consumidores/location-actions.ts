'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { recordLocationCheckin } from '@/modules/locations/server/location-checkin-service';

function toMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Operação falhou. Tente novamente.';
}

export async function recordCheckinAction(rawInput: unknown) {
  try {
    const session = await authenticateRequest();
    const result = await recordLocationCheckin(session, rawInput);
    revalidatePath('/painel/consumidores');
    revalidatePath('/painel/gestores');
    revalidatePath('/painel/simulador');
    return { ok: true as const, result };
  } catch (error) {
    return { ok: false as const, error: toMessage(error) };
  }
}
