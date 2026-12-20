'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import {
  generateIntegratorAsaasChargeLink,
  regenerateIntegratorAsaasChargeLink,
} from '@/modules/billing/server/integrator-asaas-charge-service';
import {
  syncIntegratorAsaasCharges,
  syncSingleIntegratorAsaasCharge,
} from '@/modules/billing/server/integrator-asaas-sync-service';
import { markIntegratorAsaasChargePaidManually } from '@/modules/billing/server/integrator-asaas-manual-pay-service';

export type AsaasLinkActionState = FormState & { readonly invoiceUrl?: string | null; readonly whatsappMessage?: string | null };

export async function generateIntegratorAsaasLinkAction(
  _prevState: AsaasLinkActionState,
  formData: FormData,
): Promise<AsaasLinkActionState> {
  try {
    const session = await authenticateRequest();
    const override = String(formData.get('overrideDueDate') ?? '').trim();
    const result = await generateIntegratorAsaasChargeLink(session, {
      consumerAccountId: String(formData.get('consumerAccountId') ?? ''),
      period: String(formData.get('period') ?? ''),
      ...(override ? { overrideDueDate: override } : {}),
    });
    revalidatePath('/painel/financeiro');
    return {
      ...successFormState(result.reused ? 'Link existente pronto para copiar.' : 'Link Asaas gerado com sucesso.'),
      invoiceUrl: result.invoiceUrl,
      whatsappMessage: result.whatsappMessage,
    };
  } catch (error) {
    return { ...failureFormState(error), invoiceUrl: null, whatsappMessage: null };
  }
}

export async function regenerateIntegratorAsaasLinkAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    await regenerateIntegratorAsaasChargeLink(session, { chargeId: String(formData.get('chargeId') ?? '') });
    revalidatePath('/painel/financeiro');
    return successFormState('Cobrança regenerada com novo link no Asaas.');
  } catch (error) {
    return failureFormState(error);
  }
}

export async function syncIntegratorAsaasChargeAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const res = await syncSingleIntegratorAsaasCharge(session, String(formData.get('chargeId') ?? ''));
    revalidatePath('/painel/financeiro');
    return successFormState(res.outcome === 'UNCHANGED' ? 'Status já estava atualizado.' : 'Status atualizado pelo Asaas.');
  } catch (error) {
    return failureFormState(error);
  }
}

export async function syncAllIntegratorAsaasAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    void formData;
    const session = await authenticateRequest();
    const summary = await syncIntegratorAsaasCharges(session);
    revalidatePath('/painel/financeiro');
    return successFormState(`Revisão concluída: ${summary.checked} conferida(s), ${summary.updated} atualizada(s).`);
  } catch (error) {
    return failureFormState(error);
  }
}

export async function markIntegratorAsaasManualPaidAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const result = await markIntegratorAsaasChargePaidManually(session, {
      chargeId: String(formData.get('chargeId') ?? ''),
      method: String(formData.get('method') ?? 'DINHEIRO'),
      reason: String(formData.get('reason') ?? ''),
    });
    revalidatePath('/painel/financeiro');
    return successFormState(result.message);
  } catch (error) {
    return failureFormState(error);
  }
}
