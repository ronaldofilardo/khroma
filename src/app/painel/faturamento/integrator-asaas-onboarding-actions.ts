'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import {
  connectIntegratorAsaasAccount,
  disconnectIntegratorAsaasAccount,
} from '@/modules/billing/server/integrator-asaas-account-service';
import { createIntegratorAsaasTestCharge } from '@/modules/billing/server/integrator-asaas-test-charge-service';
import type { TestChargeActionState } from '@/app/painel/financeiro/integrator-asaas-account-actions';

function revalidateOnboarding(integratorId: string): void {
  revalidatePath(`/painel/faturamento/integradores/${integratorId}`);
  revalidatePath(`/painel/faturamento/integradores/${integratorId}/asaas`);
  revalidatePath('/painel/financeiro');
}

export async function connectIntegratorAsaasOnboardingAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const integratorId = String(formData.get('integratorOrganizationId') ?? '');
  const rawEnv = String(formData.get('environment') ?? '').trim();
  const environment = rawEnv === 'SANDBOX' || rawEnv === 'PRODUCTION' ? rawEnv : undefined;
  try {
    const session = await authenticateRequest();
    await connectIntegratorAsaasAccount(session, {
      apiKey: String(formData.get('apiKey') ?? ''),
      integratorOrganizationId: integratorId,
      ...(environment ? { environment } : {}),
    });
    revalidateOnboarding(integratorId);
    return successFormState('Conta Asaas do integrador conectada e webhook configurado.');
  } catch (error) {
    return failureFormState(error);
  }
}

export async function disconnectIntegratorAsaasOnboardingAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const integratorId = String(formData.get('integratorOrganizationId') ?? '');
  try {
    const session = await authenticateRequest();
    await disconnectIntegratorAsaasAccount(session, integratorId);
    revalidateOnboarding(integratorId);
    return successFormState('Conta Asaas do integrador desconectada.');
  } catch (error) {
    return failureFormState(error);
  }
}

export async function createOnboardingTestChargeAction(
  _prevState: TestChargeActionState,
  formData: FormData,
): Promise<TestChargeActionState> {
  const integratorId = String(formData.get('integratorOrganizationId') ?? '');
  try {
    const session = await authenticateRequest();
    const result = await createIntegratorAsaasTestCharge(session, integratorId);
    revalidateOnboarding(integratorId);
    return {
      ...successFormState('Teste Pix de R$ 5,00 gerado na conta do integrador.'),
      invoiceUrl: result.invoiceUrl,
    };
  } catch (error) {
    return { ...failureFormState(error), invoiceUrl: null };
  }
}
