'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { generateAllClosingReports } from '@/modules/billing/server/closing-report-batch-service';
import { emitClosingReport } from '@/modules/billing/server/closing-report-emission-service';
import { emitComplementCharge } from '@/modules/billing/server/closing-complement-service';

export async function generateClosingReportAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const rawDay = String(formData.get('settlementDay') ?? '').trim();
    const rawOrgId = String(formData.get('integratorOrganizationId') ?? '').trim();

    const result = await generateAllClosingReports(session, {
      period: String(formData.get('period') ?? ''),
      ...(rawDay.length > 0 ? { settlementDay: Number(rawDay) } : {}),
      ...(rawOrgId.length > 0 ? { integratorOrganizationId: rawOrgId } : {}),
    });

    revalidatePath('/painel', 'layout');
    const skippedDetails = result.skipped
      .map((entry) => `${entry.name}: ${entry.reason}`)
      .join(' | ');
    if (result.generated.length === 0) {
      const reason = skippedDetails || 'Nenhum integrador elegível encontrado.';
      return { ok: false, message: `Nenhum fechamento gerado. ${reason}` };
    }
    const suffix = result.skipped.length > 0 ? ` Não gerados: ${skippedDetails}` : '';
    return successFormState(`Fechamentos gerados para ${result.generated.length} integrador(es).${suffix}`);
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
    return successFormState('Cobrança do relatório emitida.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function emitComplementChargeAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    await emitComplementCharge(session, { reportId: String(formData.get('reportId') ?? '') });

    revalidatePath('/painel', 'layout');
    return successFormState('Cobrança complementar emitida.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}
