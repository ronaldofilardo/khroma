'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { generateActivationAsaasBoleto } from '@/modules/billing/server/generate-activation-asaas-boleto-service';

/** Emite boleto real no Asaas global para a cobrança de ativação do integrador. */
export async function generateActivationAsaasBoletoAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const chargeId = String(formData.get('chargeId') ?? '').trim();
    const result = await generateActivationAsaasBoleto(session, { chargeId });
    revalidatePath('/painel', 'layout');
    revalidatePath('/painel/consumidores');

    return successFormState(
      result.alreadyGenerated
        ? 'Boleto Asaas já estava gerado para esta cobrança.'
        : 'Boleto gerado via Asaas com sucesso.',
    );
  } catch (error) {
    return failureFormState(error, formData);
  }
}
