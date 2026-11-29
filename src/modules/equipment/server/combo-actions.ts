'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import {
  assembleAndDispatchCombo,
} from './equipment-combo-assembly-service';
import { verifyAndAcceptCombo } from './equipment-combo-receipt-service';
import type { ComboActionState } from '../domain/combo-types';

export async function assembleComboAction(
  _previousState: ComboActionState,
  formData: FormData,
): Promise<ComboActionState> {
  try {
    const session = await authenticateRequest();
    const parentSerial = String(formData.get('parentSerial') ?? '');
    const rawComponents = String(formData.get('componentSerialsJson') ?? '[]');
    const integratorOrgId = String(formData.get('integratorOrgId') ?? '');
    const requestId = String(formData.get('requestId') ?? '') || undefined;
    const consumerAccountId = String(formData.get('consumerAccountId') ?? '') || undefined;
    const componentSerials = JSON.parse(rawComponents) as string[];

    const result = await assembleAndDispatchCombo(session, {
      parentSerial,
      componentSerials,
      integratorOrgId,
      requestId,
      consumerAccountId,
    });

    revalidatePath('/painel/distribuicao');
    revalidatePath('/painel/equipamentos');
    revalidatePath('/painel/estoque');
    return {
      ok: true,
      message: `Combo ${result.parentSerial} montado com ${result.componentCount} peças e despachado com sucesso!`,
    };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : 'Falha na montagem do combo.' };
  }
}

export async function verifyComboAction(
  _previousState: ComboActionState,
  formData: FormData,
): Promise<ComboActionState> {
  try {
    const session = await authenticateRequest();
    const parentSerial = String(formData.get('parentSerial') ?? '');
    const rawScanned = String(formData.get('scannedSerialsJson') ?? '[]');
    const scannedComponentSerials = JSON.parse(rawScanned) as string[];

    const result = await verifyAndAcceptCombo(session, {
      parentSerial,
      scannedComponentSerials,
    });

    revalidatePath('/painel/equipamentos');
    revalidatePath('/painel/distribuicao');
    return {
      ok: true,
      message: `Combo ${result.parentSerial} conferido com sucesso (${result.verifiedCount} itens consignados)!`,
    };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : 'Falha na conferência do combo.' };
  }
}
