'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { translateErrorMessage } from '@/lib/error-translator';
import { createProcessorUser } from './processor-user-service';

export type ProcessorUserActionState = {
  readonly ok: boolean;
  readonly message: string;
};

export async function createProcessorUserAction(
  _prevState: ProcessorUserActionState,
  formData: FormData,
): Promise<ProcessorUserActionState> {
  try {
    const session = await authenticateRequest();
    const created = await createProcessorUser(session, {
      organizationName: String(formData.get('organizationName') ?? ''),
      fullName: String(formData.get('fullName') ?? ''),
      email: String(formData.get('email') ?? ''),
      password: String(formData.get('password') ?? ''),
    });
    revalidatePath('/painel/simulador');
    return {
      ok: true,
      message: `Usuário Processador ${created.email} criado em ${created.organizationName}.`,
    };
  } catch (error) {
    return { ok: false, message: translateErrorMessage(error) };
  }
}
