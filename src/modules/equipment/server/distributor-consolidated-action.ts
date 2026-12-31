'use server';

import { authenticateRequest } from '@/server/authenticate';
import { assertAuthorized } from '@/server/authorize';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { translateErrorMessage } from '@/lib/error-translator';
import { queryDistributorConsolidatedTx } from './distributor-consolidated-repository';
import { assertDistributorGestorOrSupport } from './distributor-scope-guard';
import type { DistributorConsolidatedPayloadDto } from './partner-consolidated-types';

type ActionResult<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly message: string };

export async function loadDistributorConsolidatedAction(): Promise<ActionResult<DistributorConsolidatedPayloadDto>> {
  try {
    const session = await authenticateRequest();
    assertAuthorized(session, 'equipment:request:manage');
    const payload = await executeTenantTransaction(session, 'equipment:request:manage', async (tx) => {
      await assertDistributorGestorOrSupport(tx, session);
      return queryDistributorConsolidatedTx(tx, session.organizationId);
    });
    return { ok: true, data: payload };
  } catch (error) {
    return { ok: false, message: translateErrorMessage(error) };
  }
}
