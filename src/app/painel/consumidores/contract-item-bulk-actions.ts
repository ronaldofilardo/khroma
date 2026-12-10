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
    const chargeNotice =
      result.activationChargeId !== null
        ? '1º boleto gerado/atualizado — ativação após confirmação do pagamento.'
        : 'Gere o 1º boleto após vincular um serviço elegível.';
    return successFormState(
      `${result.enabledCount} licença(s) solicitada(s)${skippedNotice}. ${chargeNotice}`,
    );
  } catch (error) {
    return failureFormState(error, formData);
  }
}
