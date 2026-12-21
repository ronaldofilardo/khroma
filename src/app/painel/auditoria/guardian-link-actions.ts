'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { AppError } from '@/server/errors';
import type { FormState } from '@/lib/form-state';
import {
  createGuardianLink,
  revokeGuardianLink,
  verifyGuardianLink,
} from '@/modules/compliance/server/guardian-link-service';

async function runGuardianAction(
  executor: () => Promise<unknown>,
  successMessage: string,
): Promise<FormState> {
  try {
    await executor();
    revalidatePath('/painel/auditoria');
    return { ok: true, message: successMessage };
  } catch (error) {
    if (error instanceof AppError) return { ok: false, message: error.message };
    return { ok: false, message: 'Não foi possível concluir a operação.' };
  }
}

export async function createGuardianLinkAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await authenticateRequest();
  return runGuardianAction(
    () =>
      createGuardianLink(session, {
        minorFullName: String(formData.get('minorFullName') ?? ''),
        minorDocument: String(formData.get('minorDocument') ?? ''),
        guardianFullName: String(formData.get('guardianFullName') ?? ''),
        guardianDocument: String(formData.get('guardianDocument') ?? ''),
        relation: String(formData.get('relation') ?? ''),
      }),
    'Vínculo de responsável registrado como pendente.',
  );
}

export async function verifyGuardianLinkAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await authenticateRequest();
  return runGuardianAction(
    () => verifyGuardianLink(session, { linkId: String(formData.get('linkId') ?? '') }),
    'Vínculo de responsável verificado.',
  );
}

export async function revokeGuardianLinkAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await authenticateRequest();
  return runGuardianAction(
    () => revokeGuardianLink(session, { linkId: String(formData.get('linkId') ?? '') }),
    'Vínculo de responsável revogado.',
  );
}
