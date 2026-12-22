'use server';

import { z } from 'zod';
import { authenticateRequest } from '@/server/authenticate';
import { assertAuthorized } from '@/server/authorize';
import { translateErrorMessage } from '@/lib/error-translator';
import {
  exportPurchaseOrderForSupplier,
  type SupplierExportPayload,
} from './purchase-order-export-service';

type ActionResult<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly message: string };

const uuidSchema = z.string().uuid();

export async function exportPurchaseOrderCsvAction(
  purchaseOrderId: string,
): Promise<ActionResult<SupplierExportPayload>> {
  try {
    const session = await authenticateRequest();
    assertAuthorized(session, 'equipment:purchase-order:manage');
    const parsed = uuidSchema.safeParse(purchaseOrderId);
    if (!parsed.success) return { ok: false, message: 'Pedido inválido.' };
    const payload = await exportPurchaseOrderForSupplier(session, parsed.data);
    return { ok: true, data: payload };
  } catch (error) {
    return { ok: false, message: translateErrorMessage(error) };
  }
}
