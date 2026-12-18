'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { finalizeIntegratorClosing } from '@/modules/billing/server/closing-integrator-finalize-service';

/** Integrador encerra a janela de contestação e emite a cobrança líquida na hora. */
export async function finalizeIntegratorClosingAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const updated = await finalizeIntegratorClosing(session, {
      reportId: String(formData.get('reportId') ?? ''),
    });
    revalidatePath('/painel', 'layout');
    const message =
      updated.status === 'AGUARDANDO_RESOLUCAO'
        ? 'Fechamento encerrado e enviado para análise das contestações.'
        : updated.status === 'QUITADO'
          ? 'Fechamento encerrado sem saldo a cobrar.'
          : 'Fechamento encerrado e boleto gerado com sucesso.';
    return successFormState(message);
  } catch (error) {
    return failureFormState(error, formData);
  }
}
