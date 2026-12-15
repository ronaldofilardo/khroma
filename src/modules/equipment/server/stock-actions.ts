'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import type { StockActionState } from '@/app/painel/estoque/types';
import { createEquipmentBatch } from './equipment-batch-management-service';
import { dispatchCentralStockToDistributor } from './equipment-batch-dispatch-service';
import { parseCreateBatchFormData } from '../batch-schemas';
import { parseManualCentralDispatchFormData } from '../equipment-dispatch-schemas';
import { formatEquipmentActionError } from './equipment-action-error';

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
    return { ok: false, message: formatEquipmentActionError(error, 'Erro ao cadastrar lote.') };
  }
}

export async function dispatchCentralToDistributorAction(
  _prevState: StockActionState,
  formData: FormData,
): Promise<StockActionState> {
  try {
    const session = await authenticateRequest();
    const { distributorOrgId, serialNumbers, transportInvoiceNumber } = parseManualCentralDispatchFormData(formData);

    const result = await dispatchCentralStockToDistributor(session, {
      serialNumbers,
      distributorOrgId,
      transportInvoiceNumber,
    });
    revalidatePath('/painel/estoque');
    revalidatePath('/painel/distribuicao');
    revalidatePath('/painel/equipamentos');
    return { ok: true, message: `${result.count} equipamento(s) despachado(s) em trânsito para o distribuidor.` };
  } catch (error) {
    return { ok: false, message: formatEquipmentActionError(error, 'Erro no despacho.') };
  }
}
