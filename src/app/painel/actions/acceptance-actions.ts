'use server';

import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { extractTrustedClientIp } from '@/server/client-ip';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { acceptLegalDocuments } from '@/modules/compliance/server/acceptance-service';

/**
 * Aceite de termos e política (Fase 4). Erros viram FormState para aparecer
 * na tela de bloqueio, sem cair no error boundary.
 */
export async function acceptLegalDocumentsAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const requestHeaders = await headers();
    const clientIp = extractTrustedClientIp(requestHeaders);

    await acceptLegalDocuments(session, {
      versionIds: formData.getAll('versionIds').map(String),
      ipAddress: clientIp.ip,
      ipSource: clientIp.source,
      userAgent: requestHeaders.get('user-agent') ?? undefined,
    });
    revalidatePath('/painel', 'layout');
    return successFormState('Aceite registrado.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}
