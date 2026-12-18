'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { ValidationError } from '@/server/errors';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { updateAccountCommercialTerms } from '@/modules/billing/server/update-commercial-terms-service';

function parseFiniteNumber(value: FormDataEntryValue | null, label: string): number {
  const numeric = Number(String(value ?? '').replace(',', '.'));
  if (!Number.isFinite(numeric)) throw new ValidationError(`${label} inválido.`);
  return numeric;
}

/** Atualiza vencimento, comodato, margem e base da conta antes do travamento comercial. */
export async function updateAccountCommercialTermsAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const consumerAccountId = String(formData.get('consumerAccountId') ?? '');
    const dueDay = parseFiniteNumber(formData.get('dueDay'), 'Dia de vencimento');
    const contractTermMonths = parseFiniteNumber(formData.get('contractTermMonths'), 'Plano de comodato');
    const marginPercent = parseFiniteNumber(formData.get('marginPercent'), 'Percentual de margem');
    const includeProductsInMargin = formData.get('includeProductsInMargin') !== 'false';

    await updateAccountCommercialTerms(session, {
      consumerAccountId,
      dueDay,
      contractTermMonths,
      marginPercent: Number(marginPercent.toFixed(2)),
      includeProductsInMargin,
    });

    revalidatePath('/painel', 'layout');
    revalidatePath('/painel/consumidores');
    return successFormState('Condições comerciais atualizadas com sucesso.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}
