'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { authenticateRequest } from '@/server/authenticate';
import { assertAuthorized } from '@/server/authorize';
import { translateErrorMessage } from '@/lib/error-translator';
import { createPurchaseOrder } from './purchase-order-create-service';
import {
  cancelPurchaseOrder,
  markPurchaseOrderSent,
} from './purchase-order-status-service';
import { createBatchForPurchaseOrderLine } from './purchase-order-batch-service';

type ActionResult<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly message: string };

const uuidSchema = z.string().uuid();

export async function createPurchaseOrderAction(
  rawInput: {
    readonly supplierId: string;
    readonly notes?: string;
    readonly lines: readonly { readonly productId: string; readonly quantity: number }[];
  },
): Promise<ActionResult<{ readonly id: string; readonly code: string }>> {
  try {
    const session = await authenticateRequest();
    assertAuthorized(session, 'equipment:purchase-order:manage');
    const created = await createPurchaseOrder(session, rawInput);
    revalidatePath('/painel/distribuicao');
    return { ok: true, data: { id: created.id, code: created.code } };
  } catch (error) {
    return { ok: false, message: translateErrorMessage(error) };
  }
}

export async function markPurchaseOrderSentAction(
  purchaseOrderId: string,
): Promise<ActionResult<{ readonly id: string; readonly status: string }>> {
  try {
    const session = await authenticateRequest();
    assertAuthorized(session, 'equipment:purchase-order:manage');
    const parsed = uuidSchema.safeParse(purchaseOrderId);
    if (!parsed.success) return { ok: false, message: 'Pedido inválido.' };
    const updated = await markPurchaseOrderSent(session, parsed.data);
    revalidatePath('/painel/distribuicao');
    return { ok: true, data: { id: updated.id, status: updated.status } };
  } catch (error) {
    return { ok: false, message: translateErrorMessage(error) };
  }
}

export async function cancelPurchaseOrderAction(
  purchaseOrderId: string,
): Promise<ActionResult<{ readonly id: string; readonly status: string }>> {
  try {
    const session = await authenticateRequest();
    assertAuthorized(session, 'equipment:purchase-order:manage');
    const parsed = uuidSchema.safeParse(purchaseOrderId);
    if (!parsed.success) return { ok: false, message: 'Pedido inválido.' };
    const updated = await cancelPurchaseOrder(session, parsed.data);
    revalidatePath('/painel/distribuicao');
    return { ok: true, data: { id: updated.id, status: updated.status } };
  } catch (error) {
    return { ok: false, message: translateErrorMessage(error) };
  }
}

export async function createBatchFromPoLineAction(
  purchaseOrderLineId: string,
  supplierInvoiceNumber?: string,
): Promise<ActionResult<{ readonly id: string; readonly code: string }>> {
  try {
    const session = await authenticateRequest();
    assertAuthorized(session, 'equipment:purchase-order:manage');
    const parsed = uuidSchema.safeParse(purchaseOrderLineId);
    if (!parsed.success) return { ok: false, message: 'Linha de pedido inválida.' };
    const batch = await createBatchForPurchaseOrderLine(session, { purchaseOrderLineId: parsed.data, supplierInvoiceNumber });
    revalidatePath('/painel/distribuicao');
    revalidatePath('/painel/distribuicao/scanner');
    return { ok: true, data: { id: batch.id, code: batch.code } };
  } catch (error) {
    return { ok: false, message: translateErrorMessage(error) };
  }
}
