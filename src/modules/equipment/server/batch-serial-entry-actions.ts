'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import type { StockActionState } from '@/app/painel/estoque/types';
import { scanEquipmentSerialToBatch } from './equipment-scanner-service';

export async function addSerialsToBatchAction(
  _prevState: StockActionState,
  formData: FormData,
): Promise<StockActionState> {
  try {
    const session = await authenticateRequest();
    const batchId = String(formData.get('batchId') ?? '');
    const serialsText = String(formData.get('serialsText') ?? '');
    const productId = String(formData.get('productId') ?? '').trim() || undefined;

    if (!batchId) return { ok: false, message: 'Lote não selecionado.' };

    const serials = serialsText
      .split(/[\r\n,;]+/)
      .map((serial) => serial.trim())
      .filter((serial) => serial.length > 0);

    if (serials.length === 0) return { ok: false, message: 'Nenhum número de série informado.' };

    let addedCount = 0;
    for (const rawSerial of serials) {
      await scanEquipmentSerialToBatch(session, { batchId, rawSerial, productId });
      addedCount++;
    }

    revalidatePath('/painel/estoque');
    revalidatePath('/painel/estoque/scanner');
    return { ok: true, message: `${addedCount} número(s) de série registrado(s) com sucesso no estoque central!` };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : 'Erro ao adicionar seriais ao lote.' };
  }
}
