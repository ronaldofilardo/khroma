'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { translateErrorMessage } from '@/lib/error-translator';
import { toggleProcessorAccountSignal } from './processor-signal-toggle-service';

function revalidateProcessorSignalRoutes(accountId: string): void {
  revalidatePath('/painel/processador');
  revalidatePath('/painel/simulador');
  revalidatePath('/painel/consumidores');
  revalidatePath(`/painel/consumidores/${accountId}`);
  revalidatePath('/painel/integradores');
  revalidatePath('/painel/carteira-consumidores');
  revalidatePath('/painel/gestores');
}

export async function toggleProcessorSignalAction(
  formData: FormData,
): Promise<{ readonly ok: boolean; readonly message: string }> {
  try {
    const session = await authenticateRequest();
    const outcome = await toggleProcessorAccountSignal(session, {
      consumerAccountId: formData.get('consumerAccountId'),
      decision: formData.get('decision'),
    });
    revalidateProcessorSignalRoutes(outcome.consumerAccountId);
    return {
      ok: true,
      message: outcome.decision === 'RELEASE'
        ? 'Sinal liberado para o cliente.'
        : 'Sinal cortado para o cliente.',
    };
  } catch (error) {
    return { ok: false, message: translateErrorMessage(error) };
  }
}
