'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { translateErrorMessage } from '@/lib/error-translator';
import type { StockActionState } from '@/app/painel/distribuicao/stock-types';
import { scanEquipmentSerialToBatch } from './equipment-scanner-service';

export async function addSerialsToBatchAction(
  _prevState: StockActionState,
  formData: FormData,
): Promise<StockActionState> {
  let addedCount = 0;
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

    for (const rawSerial of serials) {
      await scanEquipmentSerialToBatch(session, { batchId, rawSerial, productId });
      addedCount++;
    }

    revalidatePath('/painel/distribuicao');
    revalidatePath('/painel/distribuicao/scanner');
    return { ok: true, message: `${addedCount} número(s) de série registrado(s) com sucesso no estoque central!` };
  } catch (error) {
    if (addedCount > 0) {
      revalidatePath('/painel/distribuicao');
      revalidatePath('/painel/distribuicao/scanner');
    }
    const baseMsg = translateErrorMessage(error);
    return {
      ok: false,
      message: addedCount > 0 ? `${addedCount} serial(is) salvo(s) antes do erro: ${baseMsg}` : baseMsg,
    };
  }
}
