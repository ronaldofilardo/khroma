'use server';

import { authenticateRequest } from '@/server/authenticate';
import { assertAuthorized } from '@/server/authorize';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { translateErrorMessage } from '@/lib/error-translator';
import { queryDemandConsolidationTx } from './demand-consolidation-repository';
import { queryPurchaseOrdersTx } from './purchase-order-repository';
import type { DemandTabPayloadDto } from './demand-consolidation-types';

type ActionResult<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly message: string };

export async function loadDemandTabAction(): Promise<ActionResult<DemandTabPayloadDto>> {
  try {
    const session = await authenticateRequest();
    assertAuthorized(session, 'equipment:stock-read');
    const result = await executeTenantTransaction(session, 'equipment:stock-read', async (tx) => {
      const [rows, purchaseOrders] = await Promise.all([
        queryDemandConsolidationTx(tx),
        queryPurchaseOrdersTx(tx),
      ]);
      return { rows, purchaseOrders, fetchedAtIso: new Date().toISOString() };
    });
    return { ok: true, data: result };
  } catch (error) {
    return { ok: false, message: translateErrorMessage(error) };
  }
}
