'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { createIntegrator } from '@/modules/hierarchy/server/integrator-create-service';
import { updateIntegrator } from '@/modules/hierarchy/server/integrator-update-service';

export async function createIntegratorAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    const rawPaymentFlow = String(formData.get('paymentFlow') ?? 'DIRETO');
    const paymentFlow = rawPaymentFlow === 'VIA_INTEGRADOR' ? 'VIA_INTEGRADOR' : 'DIRETO';
    const rawManagerOrgId = formData.get('managerOrganizationId');
    const managerOrgId =
      rawManagerOrgId && String(rawManagerOrgId).trim().length > 0
        ? String(rawManagerOrgId).trim()
        : null;

    const getOpt = (key: string) => {
      const val = formData.get(key);
      return val && String(val).trim() !== '' ? String(val).trim() : undefined;
    };

    await createIntegrator(session, {
      name: String(formData.get('name') ?? ''),
      document: String(formData.get('document') ?? ''),
      fullName: String(formData.get('fullName') ?? ''),
      email: String(formData.get('email') ?? ''),
      password: String(formData.get('password') ?? ''),
      managerOrganizationId: managerOrgId,
      paymentFlow,
      usesAsaas: paymentFlow === 'DIRETO',
      cep: getOpt('cep'),
      street: getOpt('street'),
      addressNumber: getOpt('addressNumber'),
      phone: getOpt('phone'),
      registrationStatus: getOpt('registrationStatus'),
      registrationStatusDate: getOpt('registrationStatusDate'),
      settlementDay: String(formData.get('settlementDay') ?? ''),
    });

    revalidatePath('/painel');
    revalidatePath('/painel/integradores');
    revalidatePath('/painel/gestores');
    return successFormState('Integrador cadastrado com sucesso.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function updateIntegratorAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    const rawPaymentFlow = String(formData.get('paymentFlow') ?? 'DIRETO');
    const paymentFlow = rawPaymentFlow === 'VIA_INTEGRADOR' ? 'VIA_INTEGRADOR' : 'DIRETO';
    const rawManagerId = formData.get('managerOrganizationId');
    const managerOrganizationId = rawManagerId && String(rawManagerId).trim().length > 0
      ? String(rawManagerId)
      : null;

    await updateIntegrator(session, {
      id: String(formData.get('id') ?? ''),
      name: String(formData.get('name') ?? ''),
      fullName: String(formData.get('fullName') ?? ''),
      email: String(formData.get('email') ?? ''),
      paymentFlow,
      managerOrganizationId,
      settlementDay: String(formData.get('settlementDay') ?? ''),
    });

    revalidatePath('/painel');
    revalidatePath('/painel/integradores');
    revalidatePath('/painel/gestores');
    return successFormState('Integrador atualizado com sucesso.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}
