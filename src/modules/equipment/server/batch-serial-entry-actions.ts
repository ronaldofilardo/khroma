'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { authenticateRequest } from '@/server/authenticate';
import { translateErrorMessage } from '@/lib/error-translator';
import type { StockActionState } from '@/app/painel/distribuicao/stock-types';
import { scanEquipmentSerialToBatch } from './equipment-scanner-service';

const serialEntrySchema = z.object({
  serialNumber: z.string().trim().min(1, 'Informe o número de série.'),
  productId: z.string().uuid('Selecione um produto válido para cada serial.'),
});

const serialEntriesListSchema = z.array(serialEntrySchema).min(1, 'Nenhum número de série informado.');

type ParsedSerialEntry = { readonly serialNumber: string; readonly productId?: string };

function parseEntriesFromFormData(
  formData: FormData,
): { readonly ok: true; readonly entries: readonly ParsedSerialEntry[] } | { readonly ok: false; readonly message: string } {
  const entriesJson = String(formData.get('serialEntriesJson') ?? '').trim();
  if (entriesJson.length > 0) {
    try {
      const parsed = serialEntriesListSchema.safeParse(JSON.parse(entriesJson));
      if (!parsed.success) {
        return { ok: false, message: parsed.error.issues[0]?.message ?? 'Dados de seriais/produtos inválidos.' };
      }
      return { ok: true, entries: parsed.data };
    } catch {
      return { ok: false, message: 'Formato inválido para lista de seriais e produtos.' };
    }
  }
  const serialsText = String(formData.get('serialsText') ?? '');
  const fallbackProductId = String(formData.get('productId') ?? '').trim() || undefined;
  const serials = serialsText.split(/[\r\n,;]+/).map((serial) => serial.trim()).filter(Boolean);
  if (serials.length === 0) return { ok: false, message: 'Nenhum número de série informado.' };
  return { ok: true, entries: serials.map((serialNumber) => ({ serialNumber, productId: fallbackProductId })) };
}

function revalidateStockPaths(): void {
  revalidatePath('/painel/distribuicao');
  revalidatePath('/painel/distribuicao/scanner');
}

export async function addSerialsToBatchAction(
  _prevState: StockActionState,
  formData: FormData,
): Promise<StockActionState> {
  let addedCount = 0;
  try {
    const session = await authenticateRequest();
    const batchId = String(formData.get('batchId') ?? '').trim();
    if (!batchId) return { ok: false, message: 'Lote não selecionado.' };

    const parsedEntries = parseEntriesFromFormData(formData);
    if (!parsedEntries.ok) return { ok: false, message: parsedEntries.message };

    for (const entry of parsedEntries.entries) {
      await scanEquipmentSerialToBatch(session, {
        batchId,
        rawSerial: entry.serialNumber,
        productId: entry.productId,
      });
      addedCount += 1;
    }

    revalidateStockPaths();
    return { ok: true, message: `${addedCount} número(s) de série registrado(s) com sucesso no estoque central!` };
  } catch (error) {
    if (addedCount > 0) revalidateStockPaths();
    const baseMsg = translateErrorMessage(error);
    return {
      ok: false,
      message: addedCount > 0 ? `${addedCount} serial(is) salvo(s) antes do erro: ${baseMsg}` : baseMsg,
    };
  }
}
