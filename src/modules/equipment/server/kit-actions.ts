'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import {
  assembleAndDispatchKit,
} from './equipment-kit-assembly-service';
import { verifyAndAcceptKit } from './equipment-kit-receipt-service';
import type { KitActionState } from '../domain/kit-types';

export async function assembleKitAction(
  _previousState: KitActionState,
  formData: FormData,
): Promise<KitActionState> {
  try {
    const session = await authenticateRequest();
    const parentSerial = String(formData.get('parentSerial') ?? '');
    const rawComponents = String(formData.get('componentSerialsJson') ?? '[]');
    const integratorOrgId = String(formData.get('integratorOrgId') ?? '');
    const requestId = String(formData.get('requestId') ?? '') || undefined;
    const consumerAccountId = String(formData.get('consumerAccountId') ?? '') || undefined;
    const componentSerials = JSON.parse(rawComponents) as string[];

    const result = await assembleAndDispatchKit(session, {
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
      message: `Kit ${result.parentSerial} montado com ${result.componentCount} peças e despachado com sucesso!`,
    };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : 'Falha na montagem do kit.' };
  }
}

export async function verifyKitAction(
  _previousState: KitActionState,
  formData: FormData,
): Promise<KitActionState> {
  try {
    const session = await authenticateRequest();
    const parentSerial = String(formData.get('parentSerial') ?? '');
    const rawScanned = String(formData.get('scannedSerialsJson') ?? '[]');
    const scannedComponentSerials = JSON.parse(rawScanned) as string[];

    const result = await verifyAndAcceptKit(session, {
      parentSerial,
      scannedComponentSerials,
    });

    revalidatePath('/painel/equipamentos');
    revalidatePath('/painel/distribuicao');
    return {
      ok: true,
      message: `Kit ${result.parentSerial} conferido com sucesso (${result.verifiedCount} itens consignados)!`,
    };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : 'Falha na conferência do kit.' };
  }
}
