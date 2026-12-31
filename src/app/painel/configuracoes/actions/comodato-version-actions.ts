'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { GLOBAL_CACHE_TAGS, invalidateGlobalCacheTag } from '@/server/global-config-cache';
import { ValidationError } from '@/server/errors';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { publishComodatoVersion } from '@/modules/catalog/server/comodato-version-publish-service';
import { parseOptionalFormString } from './form-fields';

function parseEntriesPayload(rawJson: FormDataEntryValue | null): unknown {
  if (typeof rawJson !== 'string' || rawJson.trim() === '') {
    throw new ValidationError('Nenhum valor de comodato foi enviado.');
  }
  try {
    return JSON.parse(rawJson);
  } catch {
    throw new ValidationError('Formato inválido para a lista de valores de comodato.');
  }
}

export async function publishComodatoVersionAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const entries = parseEntriesPayload(formData.get('entriesJson'));
    const rawEffectiveFrom = parseOptionalFormString(formData, 'effectiveFrom');
    const effectiveFrom = rawEffectiveFrom ? new Date(rawEffectiveFrom) : new Date();
    const notes = parseOptionalFormString(formData, 'notes');

    const result = await publishComodatoVersion(session, {
      effectiveFrom,
      notes,
      entries,
    });

    invalidateGlobalCacheTag(GLOBAL_CACHE_TAGS.COMODATO_VERSIONS);
    invalidateGlobalCacheTag(GLOBAL_CACHE_TAGS.ACTIVE_PRODUCTS_CATALOG);
    revalidatePath('/painel', 'layout');
    return successFormState(
      `Versão v${result.version} do comodato publicada (${result.changedCount} produto(s) atualizado(s)).`,
    );
  } catch (error) {
    return failureFormState(error, formData);
  }
}
