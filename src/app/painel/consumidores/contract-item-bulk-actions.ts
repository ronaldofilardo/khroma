'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { enableAllAccountAssets } from '@/modules/contracts/server/contract-item-bulk-enable-service';

/** Server Action que ativa em lote todas as licenças elegíveis da conta. */
export async function enableAllAccountAssetsAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const result = await enableAllAccountAssets(session, {
      consumerAccountId: String(formData.get('consumerAccountId') ?? ''),
    });

    revalidatePath('/painel', 'layout');
    const skippedNotice =
      result.skippedCount > 0
        ? ` (${result.skippedCount} pendente(s) ignorada(s))`
        : '';
    return successFormState(
      `${result.enabledCount} licença(s) ativada(s) com sucesso${skippedNotice}. Gere o 1º boleto no card da conta.`,
    );
  } catch (error) {
    return failureFormState(error, formData);
  }
}
