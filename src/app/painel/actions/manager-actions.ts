'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { createManager } from '@/modules/hierarchy/server/manager-create-service';
import { updateManager } from '@/modules/hierarchy/server/manager-update-service';

export async function createManagerAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    const isDistributor =
      formData.get('isDistributor') === 'on' || formData.get('isDistributor') === 'true';

    const rawCommission = formData.get('commissionPercent');
    const commissionPercent = rawCommission ? String(rawCommission) : '0';

    const rawRegionName = formData.get('regionName');
    const regionName = rawRegionName ? String(rawRegionName) : undefined;
    const rawAssignedDdds = formData.get('assignedDdds');
    const assignedDdds = rawAssignedDdds ? String(rawAssignedDdds) : undefined;

    const getOpt = (key: string) => {
      const val = formData.get(key);
      return val && String(val).trim() !== '' ? String(val).trim() : undefined;
    };

    await createManager(session, {
      name: String(formData.get('name') ?? ''),
      document: String(formData.get('document') ?? ''),
      fullName: String(formData.get('fullName') ?? ''),
      email: String(formData.get('email') ?? ''),
      password: String(formData.get('password') ?? ''),
      isDistributor,
      commissionPercent,
      regionName,
      assignedDdds,
      cep: getOpt('cep'),
      street: getOpt('street'),
      addressNumber: getOpt('addressNumber'),
      phone: getOpt('phone'),
      registrationStatus: getOpt('registrationStatus'),
      registrationStatusDate: getOpt('registrationStatusDate'),
    });

    revalidatePath('/painel', 'layout');
    return successFormState('Gestor cadastrado com sucesso.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function updateManagerAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    const isDistributor =
      formData.get('isDistributor') === 'on' || formData.get('isDistributor') === 'true';

    const rawCommission = formData.get('commissionPercent');
    const commissionPercent = rawCommission ? String(rawCommission) : undefined;

    const rawRegionName = formData.get('regionName');
    const regionName = rawRegionName ? String(rawRegionName) : undefined;
    const rawAssignedDdds = formData.get('assignedDdds');
    const assignedDdds = rawAssignedDdds ? String(rawAssignedDdds) : undefined;

    const getOpt = (key: string) => {
      const val = formData.get(key);
      return val && String(val).trim() !== '' ? String(val).trim() : undefined;
    };

    await updateManager(session, {
      id: String(formData.get('id') ?? ''),
      name: String(formData.get('name') ?? ''),
      fullName: String(formData.get('fullName') ?? ''),
      email: String(formData.get('email') ?? ''),
      isDistributor,
      commissionPercent,
      regionName,
      assignedDdds,
      cep: getOpt('cep'),
      street: getOpt('street'),
      addressNumber: getOpt('addressNumber'),
      phone: getOpt('phone'),
      registrationStatus: getOpt('registrationStatus'),
      registrationStatusDate: getOpt('registrationStatusDate'),
    });

    revalidatePath('/painel', 'layout');
    return successFormState('Gestor atualizado com sucesso.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}
