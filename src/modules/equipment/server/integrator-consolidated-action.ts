'use server';

import { authenticateRequest } from '@/server/authenticate';
import { assertAuthorized } from '@/server/authorize';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { translateErrorMessage } from '@/lib/error-translator';
import { queryIntegratorConsolidatedTx } from './integrator-consolidated-repository';
import type { IntegratorConsolidatedPayloadDto } from './partner-consolidated-types';

type ActionResult<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly message: string };

export async function loadIntegratorConsolidatedAction(): Promise<ActionResult<IntegratorConsolidatedPayloadDto>> {
  try {
    const session = await authenticateRequest();
    assertAuthorized(session, 'equipment:receive');
    const payload = await executeTenantTransaction(session, 'equipment:receive', (tx) =>
      queryIntegratorConsolidatedTx(tx, session.organizationId),
    );
    return { ok: true, data: payload };
  } catch (error) {
    return { ok: false, message: translateErrorMessage(error) };
  }
}
