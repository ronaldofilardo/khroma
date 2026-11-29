'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { generateClosingReport } from '@/modules/billing/server/closing-report-generation-service';
import { emitClosingReport } from '@/modules/billing/server/closing-report-emission-service';

export async function generateClosingReportAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    await generateClosingReport(session, { period: String(formData.get('period') ?? '') });

    revalidatePath('/painel', 'layout');
    return successFormState('Fechamento gerado: retrato das licenças ligadas e taxas do período.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function emitClosingReportAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    await emitClosingReport(session, { reportId: String(formData.get('reportId') ?? '') });

    revalidatePath('/painel', 'layout');
    return successFormState('Cobrança do relatório emitida com vencimento em 10 dias.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}
