'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { translateErrorMessage } from '@/lib/error-translator';
import { submitGestorDistributionInvoice } from './gestor-distribution-invoice-service';

export type SubmitGestorInvoiceResult =
  | { readonly ok: true; readonly id: string }
  | { readonly ok: false; readonly message: string };

export async function submitGestorDistributionInvoiceAction(rawInput: {
  readonly period: string;
  readonly invoiceNumber: string;
  readonly invoiceAmount: string | number;
}): Promise<SubmitGestorInvoiceResult> {
  try {
    const session = await authenticateRequest();
    const created = await submitGestorDistributionInvoice(session, rawInput);
    revalidatePath('/painel/extrato');
    return { ok: true, id: created.id };
  } catch (error) {
    return { ok: false, message: translateErrorMessage(error) };
  }
}
