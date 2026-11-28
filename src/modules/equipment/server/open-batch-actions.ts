'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import type { StockActionState } from '@/app/painel/estoque/types';
import { createOpenEquipmentBatch } from './equipment-batch-management-service';

export async function createOpenBatchAction(
  _prevState: StockActionState,
  formData: FormData,
): Promise<StockActionState> {
  try {
    const session = await authenticateRequest();
    const code = String(formData.get('code') ?? '');
    const supplierId = String(formData.get('supplierId') ?? '');
    const notes = String(formData.get('notes') ?? '');
    const rawEntries = String(formData.get('productEntriesJson') ?? '[]');
    const productEntries = JSON.parse(rawEntries) as { productId: string; quantity: number }[];

    const batch = await createOpenEquipmentBatch(session, { code, supplierId, productEntries, notes });
    revalidatePath('/painel/estoque');
    revalidatePath('/painel/estoque/scanner');
    return {
      ok: true,
      message: `Lote ${batch.code} aberto com sucesso! Pronto para conferência (${batch.expectedQuantity} un. esperadas).`,
    };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : 'Erro ao abrir lote.' };
  }
}
