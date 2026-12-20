'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import {
  connectIntegratorAsaasAccount,
  disconnectIntegratorAsaasAccount,
} from '@/modules/billing/server/integrator-asaas-account-service';
import { createIntegratorAsaasTestCharge } from '@/modules/billing/server/integrator-asaas-test-charge-service';

export type TestChargeActionState = FormState & { readonly invoiceUrl?: string | null };

export async function connectIntegratorAsaasAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    await connectIntegratorAsaasAccount(session, {
      apiKey: String(formData.get('apiKey') ?? ''),
    });
    revalidatePath('/painel/financeiro');
    return successFormState('Conta Asaas conectada e webhook configurado automaticamente.');
  } catch (error) {
    return failureFormState(error);
  }
}

export async function disconnectIntegratorAsaasAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    void formData;
    const session = await authenticateRequest();
    await disconnectIntegratorAsaasAccount(session);
    revalidatePath('/painel/financeiro');
    return successFormState('Conta Asaas desconectada com sucesso.');
  } catch (error) {
    return failureFormState(error);
  }
}

export async function createIntegratorAsaasTestChargeAction(
  _prevState: TestChargeActionState,
  formData: FormData,
): Promise<TestChargeActionState> {
  try {
    void formData;
    const session = await authenticateRequest();
    const result = await createIntegratorAsaasTestCharge(session);
    revalidatePath('/painel/financeiro');
    return {
      ...successFormState('Cobrança Pix de teste (R$ 5,00) gerada. Pague de outra conta bancária para confirmar.'),
      invoiceUrl: result.invoiceUrl,
    };
  } catch (error) {
    return { ...failureFormState(error), invoiceUrl: null };
  }
}
