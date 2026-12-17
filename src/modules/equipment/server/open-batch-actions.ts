'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { translateErrorMessage } from '@/lib/error-translator';
import type { StockActionState } from '@/app/painel/distribuicao/stock-types';
import { createOpenEquipmentBatch } from './open-batch-creation-service';
import { parseCreateOpenBatchFormData } from '../batch-schemas';

export async function createOpenBatchAction(
  _prevState: StockActionState,
  formData: FormData,
): Promise<StockActionState> {
  try {
    const session = await authenticateRequest();
    const { code, supplierId, supplierInvoiceNumber, notes, productEntries } = parseCreateOpenBatchFormData(formData);

    const batch = await createOpenEquipmentBatch(session, {
      code,
      supplierId,
      supplierInvoiceNumber,
      productEntries,
      notes,
    });
    revalidatePath('/painel/distribuicao');
    revalidatePath('/painel/distribuicao/scanner');
    return {
      ok: true,
      message: `Lote ${batch.code} aberto com sucesso! Pronto para conferência (${batch.expectedQuantity} un. esperadas).`,
    };
  } catch (error) {
    return { ok: false, message: translateErrorMessage(error) };
  }
}
