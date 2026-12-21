'use server';

import { z } from 'zod';
import { authenticateRequest } from '@/server/authenticate';
import { assertAuthorized } from '@/server/authorize';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { translateErrorMessage } from '@/lib/error-translator';
import {
  queryBatchesPaginatedTx,
  queryBatchSerialsTx,
  querySuporteDispatchTabTx,
} from './suporte-distribution-tab-repository';

const pageSchema = z.object({
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(30),
});

const batchIdSchema = z.string().uuid();

type ActionResult<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly message: string };

export async function listSuporteBatchesAction(
  rawInput: { readonly page?: number; readonly pageSize?: number } = {},
): Promise<ActionResult<Awaited<ReturnType<typeof queryBatchesPaginatedTx>>>> {
  try {
    const session = await authenticateRequest();
    assertAuthorized(session, 'equipment:stock-read');
    const parsed = pageSchema.safeParse(rawInput);
    if (!parsed.success) return { ok: false, message: 'Parâmetros de paginação inválidos.' };
    const data = await executeTenantTransaction(session, 'equipment:stock-read', (tx) =>
      queryBatchesPaginatedTx(tx, parsed.data),
    );
    return { ok: true, data };
  } catch (error) {
    return { ok: false, message: translateErrorMessage(error) };
  }
}

export async function listBatchSerialsAction(
  batchId: string,
): Promise<ActionResult<Awaited<ReturnType<typeof queryBatchSerialsTx>>>> {
  try {
    const session = await authenticateRequest();
    assertAuthorized(session, 'equipment:stock-read');
    const parsed = batchIdSchema.safeParse(batchId);
    if (!parsed.success) return { ok: false, message: 'Identificador de lote inválido.' };
    const data = await executeTenantTransaction(session, 'equipment:stock-read', (tx) =>
      queryBatchSerialsTx(tx, parsed.data),
    );
    return { ok: true, data };
  } catch (error) {
    return { ok: false, message: translateErrorMessage(error) };
  }
}

export async function listSuporteDispatchTabAction(
  rawInput: { readonly page?: number; readonly pageSize?: number } = {},
): Promise<ActionResult<Awaited<ReturnType<typeof querySuporteDispatchTabTx>>>> {
  try {
    const session = await authenticateRequest();
    assertAuthorized(session, 'equipment:stock-read');
    const parsed = pageSchema.safeParse(rawInput);
    if (!parsed.success) return { ok: false, message: 'Parâmetros de paginação inválidos.' };
    const data = await executeTenantTransaction(session, 'equipment:stock-read', (tx) =>
      querySuporteDispatchTabTx(tx, session, parsed.data),
    );
    return { ok: true, data };
  } catch (error) {
    return { ok: false, message: translateErrorMessage(error) };
  }
}
