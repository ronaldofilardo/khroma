'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { validateSupplierInvoice } from '@/modules/distribution/server/distribution-supplier-invoice-service';
import { paySupplierGroup } from '@/modules/distribution/server/distribution-supplier-payment-service';

export async function validateSupplierInvoiceAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const rawLineIds = String(formData.get('lineIds') ?? '');
    const companyId = String(formData.get('actorCompanyId') ?? '').trim();
    const orgId = String(formData.get('actorOrgId') ?? '').trim();

    const result = await validateSupplierInvoice(session, {
      period: String(formData.get('period') ?? ''),
      actorCompanyId: companyId.length > 0 ? companyId : null,
      actorOrgId: orgId.length > 0 ? orgId : null,
      lineIds: rawLineIds.split(',').filter((entry) => entry.length > 0),
      invoiceNumber: String(formData.get('invoiceNumber') ?? ''),
      invoiceAmount: String(formData.get('invoiceAmount') ?? ''),
    });

    revalidatePath('/painel', 'layout');
    const diffLabel =
      Math.abs(result.divergence) >= 0.01
        ? ` (divergência registrada: ${result.divergence > 0 ? '+' : ''}R$ ${result.divergence.toFixed(2).replace('.', ',')})`
        : '';
    return successFormState(`NF validada em ${result.updatedCount} linha(s)${diffLabel}.`);
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function paySupplierGroupAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const rawLineIds = String(formData.get('lineIds') ?? '');

    const result = await paySupplierGroup(session, {
      period: String(formData.get('period') ?? ''),
      lineIds: rawLineIds.split(',').filter((entry) => entry.length > 0),
    });

    revalidatePath('/painel', 'layout');
    return successFormState(`Pagamento registrado em ${result.paidCount} linha(s) (${result.runCount} lote(s)).`);
  } catch (error) {
    return failureFormState(error, formData);
  }
}
