'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { createLegalDocumentVersion } from '@/modules/compliance/server/compliance-service';
import { createGuardianLink } from '@/modules/compliance/server/guardian-link-service';

export async function createDocumentVersionAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    await createLegalDocumentVersion(session, {
      type: String(formData.get('type') ?? 'TERMOS_DE_USO'),
      title: String(formData.get('title') ?? ''),
      version: String(formData.get('version') ?? '1.0'),
      content: String(formData.get('content') ?? ''),
      status: String(formData.get('status') ?? 'PENDENTE_VALIDACAO_JURIDICA'),
    });

    revalidatePath('/painel/compliance');
    return successFormState('Versão de documento registrada com sucesso.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function createGuardianLinkAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    const verified = formData.get('verified') === 'true' || formData.get('verified') === 'on';

    await createGuardianLink(session, {
      minorFullName: String(formData.get('minorFullName') ?? ''),
      minorDocument: formData.get('minorDocument') ? String(formData.get('minorDocument')) : undefined,
      guardianFullName: String(formData.get('guardianFullName') ?? ''),
      guardianDocument: formData.get('guardianDocument') ? String(formData.get('guardianDocument')) : undefined,
      relation: String(formData.get('relation') ?? 'PAI') as 'PAI' | 'MAE' | 'TUTOR_LEGAL',
      verified,
    });

    revalidatePath('/painel/compliance');
    return successFormState('Vínculo de responsável registrado com sucesso.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}
