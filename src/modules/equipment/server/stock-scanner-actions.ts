'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { translateErrorMessage } from '@/lib/error-translator';
import { scanEquipmentSerialToBatch } from './equipment-scanner-service';
import { removeScannedSerialFromBatch } from './equipment-scanner-remove-service';
import type { ScannerActionState } from '../domain/scanner-types';

export async function scanSerialAction(
  _previousState: ScannerActionState,
  formData: FormData,
): Promise<ScannerActionState> {
  try {
    const session = await authenticateRequest();
    const batchId = String(formData.get('batchId') ?? '');
    const rawSerial = String(formData.get('rawSerial') ?? '');

    if (!batchId || !rawSerial) {
      return { ok: false, message: 'Identificador do lote e número de série são obrigatórios.' };
    }

    const result = await scanEquipmentSerialToBatch(session, { batchId, rawSerial });
    revalidatePath('/painel/distribuicao');
    revalidatePath('/painel/distribuicao/scanner');

    const suffix = result.allocation ? ` — ${result.allocation.destinationLabel}` : '';
    return {
      ok: true,
      message: `S/N ${result.serialNumber} registrado (${result.registeredCount}/${result.expectedQuantity})${suffix}.`,
      payload: result,
    };
  } catch (error) {
    return { ok: false, message: translateErrorMessage(error) };
  }
}

export async function removeSerialAction(
  _previousState: ScannerActionState,
  formData: FormData,
): Promise<ScannerActionState> {
  try {
    const session = await authenticateRequest();
    const batchId = String(formData.get('batchId') ?? '');
    const serialNumber = String(formData.get('serialNumber') ?? '');

    if (!batchId || !serialNumber) {
      return { ok: false, message: 'Lote e serial são obrigatórios para estorno.' };
    }

    const result = await removeScannedSerialFromBatch(session, { batchId, serialNumber });
    if (result.removedCount === 0) {
      return { ok: false, message: `S/N ${serialNumber} não encontrado ou já movimentado.` };
    }
    revalidatePath('/painel/distribuicao');
    revalidatePath('/painel/distribuicao/scanner');

    return { ok: true, message: `S/N ${serialNumber} removido do lote.` };
  } catch (error) {
    return { ok: false, message: translateErrorMessage(error) };
  }
}
