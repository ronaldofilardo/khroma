'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { generateDistributionRun } from '@/modules/distribution/server/distribution-generation-service';

/**
 * Server Actions da apuração (Sprint I, Q-12). Mesmo contrato de F6: falha
 * vira `FormState` amigável com valores preservados; sucesso limpa o
 * formulário. `revalidatePath('/painel', 'layout')`.
 */

export async function generateDistributionAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    const result = await generateDistributionRun(session, {
      period: String(formData.get('period') ?? ''),
    });

    revalidatePath('/painel', 'layout');
    return successFormState(
      `Apuração gerada: ${result.runCount} lote(s), base de ${result.baseTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} em ${result.licenseTotal} licença(s); taxa de ${result.feeExcludedAmount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} fora da base.`,
    );
  } catch (error) {
    return failureFormState(error, formData);
  }
}
