'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { GLOBAL_CACHE_TAGS, invalidateGlobalCacheTag } from '@/server/global-config-cache';
import { AppError } from '@/server/errors';
import type { FormState } from '@/lib/form-state';
import {
  createLegalVersionDraft,
  publishLegalVersion,
  returnLegalVersionToDraft,
  submitLegalVersionForReview,
} from '@/modules/compliance/server/legal-version-service';

async function runAction(
  executor: () => Promise<unknown>,
  successMessage: string,
): Promise<FormState> {
  try {
    await executor();
    revalidatePath('/painel/auditoria');
    return { ok: true, message: successMessage };
  } catch (error) {
    if (error instanceof AppError) return { ok: false, message: error.message };
    return { ok: false, message: 'Não foi possível concluir a operação jurídica.' };
  }
}

export async function createLegalVersionDraftAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await authenticateRequest();
  return runAction(
    () =>
      createLegalVersionDraft(session, {
        documentId: String(formData.get('documentId') ?? ''),
        version: String(formData.get('version') ?? ''),
        content: String(formData.get('content') ?? ''),
      }),
    'Rascunho de versão jurídica criado.',
  );
}

export async function submitLegalVersionAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await authenticateRequest();
  return runAction(
    () => submitLegalVersionForReview(session, { versionId: String(formData.get('versionId') ?? '') }),
    'Versão enviada para validação jurídica.',
  );
}

export async function returnLegalVersionAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await authenticateRequest();
  return runAction(
    () => returnLegalVersionToDraft(session, { versionId: String(formData.get('versionId') ?? '') }),
    'Versão retornada para rascunho.',
  );
}

export async function publishLegalVersionAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await authenticateRequest();
  return runAction(
    async () => {
      await publishLegalVersion(session, { versionId: String(formData.get('versionId') ?? '') });
      invalidateGlobalCacheTag(GLOBAL_CACHE_TAGS.LEGAL_VIGENT_VERSIONS);
    },
    'Versão publicada como VIGENTE.',
  );
}
