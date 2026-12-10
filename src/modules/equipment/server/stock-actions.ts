'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import type { StockActionState } from '@/app/painel/estoque/types';
import { createEquipmentBatch } from './equipment-batch-management-service';
import { dispatchCentralStockToDistributor } from './equipment-batch-dispatch-service';
import { parseCreateBatchFormData } from '../batch-schemas';


function parseSerialList(rawEntry: FormDataEntryValue | null): string[] {
  if (typeof rawEntry !== 'string') return [];
  return rawEntry.split(/[\r\n,;]+/).map((serial) => serial.trim()).filter((serial) => serial.length > 0);
}

export async function createBatchAction(
  _prevState: StockActionState,
  formData: FormData,
): Promise<StockActionState> {
  try {
    const session = await authenticateRequest();
    const { code, supplierId, supplierInvoiceNumber, notes, productEntries } = parseCreateBatchFormData(formData);

    const batch = await createEquipmentBatch(session, {
      code,
      supplierId,
      supplierInvoiceNumber,
      productEntries,
      notes,
    });
    revalidatePath('/painel/estoque');
    revalidatePath('/painel/estoque/scanner');
    const filledCount = productEntries.reduce(
      (sum, entry) => sum + entry.serialNumbers.filter((serial) => serial.trim().length > 0).length,
      0,
    );
    const message =
      batch.status === 'CONCLUIDO'
        ? `Lote ${code} cadastrado com todos os ${batch.expectedQuantity} seriais!`
        : batch.status === 'EM_RECEBIMENTO'
          ? `Lote ${code} salvo com ${filledCount} de ${batch.expectedQuantity} seriais. Restante em conferência!`
          : `Lote ${code} aberto com sucesso (${batch.expectedQuantity} un. esperadas)!`;
    return { ok: true, message };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : 'Erro ao cadastrar lote.' };
  }
}

export async function dispatchCentralToDistributorAction(
  _prevState: StockActionState,
  formData: FormData,
): Promise<StockActionState> {
  try {
    const session = await authenticateRequest();
    const distributorOrgId = String(formData.get('distributorOrgId') ?? '');
    const serialNumbers = parseSerialList(formData.get('serialNumbers'));
    const transportInvoiceNumber = String(formData.get('transportInvoiceNumber') ?? '').trim() || null;

    if (!distributorOrgId) return { ok: false, message: 'Selecione um gestor distribuidor para despacho.' };
    if (serialNumbers.length === 0) return { ok: false, message: 'Nenhum equipamento selecionado.' };

    const result = await dispatchCentralStockToDistributor(session, {
      serialNumbers,
      distributorOrgId,
      transportInvoiceNumber,
    });
    revalidatePath('/painel/estoque');
    revalidatePath('/painel/distribuicao');
    return { ok: true, message: `${result.count} totem(s) despachado(s) em trânsito para o distribuidor.` };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : 'Erro no despacho.' };
  }
}
