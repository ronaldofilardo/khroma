'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { detectReceiptLinks } from '@/modules/contracts/server/receipt-link-read';
import {
  assembleAndDispatchKit,
} from './equipment-kit-assembly-service';
import { verifyAndAcceptKit } from './equipment-kit-receipt-service';
import type { KitActionState } from '../domain/kit-types';
import { formatEquipmentActionError, safeParseJsonArray } from './equipment-action-error';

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
    const transportInvoiceNumber = (formData.get('transportInvoiceNumber') as string)?.trim() || null;
    const componentSerials = safeParseJsonArray(rawComponents, 'Lista de componentes do kit inválida.') as string[];

    const result = await assembleAndDispatchKit(session, {
      parentSerial,
      componentSerials,
      integratorOrgId,
      requestId,
      consumerAccountId,
      transportInvoiceNumber,
    });

    revalidatePath('/painel/distribuicao');
    revalidatePath('/painel/equipamentos');
    revalidatePath('/painel/consumidores');
    return {
      ok: true,
      message: `Kit ${result.parentSerial} montado com ${result.componentCount} peças e despachado com sucesso!`,
    };
  } catch (error) {
    return { ok: false, message: formatEquipmentActionError(error, 'Falha na montagem do kit.') };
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
    const scannedComponentSerials = safeParseJsonArray(rawScanned, 'Lista de seriais conferidos inválida.') as string[];

    const result = await verifyAndAcceptKit(session, {
      parentSerial,
      scannedComponentSerials,
    });

    revalidatePath('/painel/equipamentos');
    revalidatePath('/painel/distribuicao');
    revalidatePath('/painel/consumidores');
    let links: Awaited<ReturnType<typeof detectReceiptLinks>> = [];
    let linkWarning = '';
    try {
      links = await detectReceiptLinks(session, result.allSerials);
    } catch {
      linkWarning = ' Vincule os seriais manualmente na conta do cliente.';
    }
    return {
      ok: true,
      message: `Kit ${result.parentSerial} conferido com sucesso (${result.verifiedCount} itens consignados)!${linkWarning}`,
      ...(links.length > 0 ? { links } : {}),
      ...(result.nextConsumer ? { nextConsumer: result.nextConsumer } : {}),
    };
  } catch (error) {
    return { ok: false, message: formatEquipmentActionError(error, 'Falha na conferência do kit.') };
  }
}
