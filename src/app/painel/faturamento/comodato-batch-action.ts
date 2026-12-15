'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { safeParseJsonArray } from '@/modules/equipment/server/equipment-action-error';
import { emitAndSendComodatoBoletoBatch } from '@/modules/billing/server/comodato-request-boleto-batch-service';

export async function emitAndSendComodatoBoletoBatchAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const reference = String(formData.get('reference') ?? '').trim();
    const entries = safeParseJsonArray(
      String(formData.get('entriesJson') ?? '[]'),
      'Seleção de pedidos inválida para reserva em lote.',
    );

    const outcome = await emitAndSendComodatoBoletoBatch(session, {
      entries,
      dueDate: String(formData.get('dueDate') ?? ''),
      reference: reference === '' ? undefined : reference,
    });
    revalidatePath('/painel', 'layout');

    if (outcome.succeeded.length === 0) {
      const reasons = outcome.failed.map((entry) => entry.reason).join(' | ');
      return failureFormState(new Error(`Nenhum boleto foi enviado: ${reasons}`), formData);
    }

    const totalSerials = outcome.succeeded.reduce((sum, entry) => sum + entry.reservedSerials.length, 0);
    const failSuffix =
      outcome.failed.length > 0
        ? ` Falhas (${outcome.failed.length}): ${outcome.failed.map((entry) => entry.reason).join(' | ')}`
        : '';

    return successFormState(
      `Boletos enviados em lote: ${outcome.succeeded.length} pedido(s) · ${totalSerials} S/N(s) reservado(s).${failSuffix}`,
    );
  } catch (error) {
    return failureFormState(error, formData);
  }
}
