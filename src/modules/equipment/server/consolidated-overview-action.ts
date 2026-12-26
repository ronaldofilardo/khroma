'use server';

import { authenticateRequest } from '@/server/authenticate';
import { assertAuthorized } from '@/server/authorize';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { translateErrorMessage } from '@/lib/error-translator';
import { queryConsolidatedOverviewTx } from './consolidated-overview-repository';
import type { ConsolidatedOverviewPayloadDto } from './consolidated-overview-types';

type ActionResult<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly message: string };

export async function loadConsolidatedOverviewAction(): Promise<ActionResult<ConsolidatedOverviewPayloadDto>> {
  try {
    const session = await authenticateRequest();
    assertAuthorized(session, 'equipment:stock-read');
    const payload = await executeTenantTransaction(session, 'equipment:stock-read', (tx) =>
      queryConsolidatedOverviewTx(tx),
    );
    return { ok: true, data: payload };
  } catch (error) {
    return { ok: false, message: translateErrorMessage(error) };
  }
}
