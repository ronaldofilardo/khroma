'use server';

import { z } from 'zod';
import { authenticateRequest } from '@/server/authenticate';
import { assertAuthorized } from '@/server/authorize';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { translateErrorMessage } from '@/lib/error-translator';
import {
  queryDistributorOperationalStockTx,
  queryDistributorReceivedTabTx,
  queryDistributorSentRequestsTx,
} from './distributor-distribution-tab-repository';
import { assertDistributorGestorOrSupport } from './distributor-scope-guard';

const pageSchema = z.object({
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(50),
});

type ActionResult<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly message: string };

export async function listDistributorReceivedTabAction(
  rawInput: { readonly page?: number; readonly pageSize?: number } = {},
): Promise<ActionResult<Awaited<ReturnType<typeof queryDistributorReceivedTabTx>>>> {
  try {
    const session = await authenticateRequest();
    assertAuthorized(session, 'equipment:request:manage');
    const parsed = pageSchema.safeParse(rawInput);
    if (!parsed.success) return { ok: false, message: 'Parâmetros de paginação inválidos.' };
    const data = await executeTenantTransaction(session, 'equipment:request:manage', async (tx) => {
      await assertDistributorGestorOrSupport(tx, session);
      return queryDistributorReceivedTabTx(tx, session, parsed.data);
    });
    return { ok: true, data };
  } catch (error) {
    return { ok: false, message: translateErrorMessage(error) };
  }
}

export async function listDistributorSentTabAction(
  rawInput: { readonly page?: number; readonly pageSize?: number } = {},
): Promise<ActionResult<Awaited<ReturnType<typeof queryDistributorSentRequestsTx>>>> {
  try {
    const session = await authenticateRequest();
    assertAuthorized(session, 'equipment:request');
    const parsed = pageSchema.safeParse(rawInput);
    if (!parsed.success) return { ok: false, message: 'Parâmetros de paginação inválidos.' };
    const data = await executeTenantTransaction(session, 'equipment:request', async (tx) => {
      await assertDistributorGestorOrSupport(tx, session);
      return queryDistributorSentRequestsTx(tx, session.organizationId, parsed.data);
    });
    return { ok: true, data };
  } catch (error) {
    return { ok: false, message: translateErrorMessage(error) };
  }
}

export async function listDistributorOperationalStockAction(): Promise<
  ActionResult<Awaited<ReturnType<typeof queryDistributorOperationalStockTx>>>
> {
  try {
    const session = await authenticateRequest();
    assertAuthorized(session, 'equipment:request:manage');
    const data = await executeTenantTransaction(session, 'equipment:request:manage', async (tx) => {
      await assertDistributorGestorOrSupport(tx, session);
      return queryDistributorOperationalStockTx(tx, session.organizationId, 150);
    });
    return { ok: true, data };
  } catch (error) {
    return { ok: false, message: translateErrorMessage(error) };
  }
}
