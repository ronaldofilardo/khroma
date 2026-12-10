import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import {
  sortBatchDispatchEntries,
  validateBatchDispatchEntries,
  type BatchDispatchEntry,
} from '../domain/batch-dispatch-rules';
import { fulfillSuporteEquipmentRequest } from './equipment-suporte-dispatch-service';

export type BatchDispatchSuccess = {
  readonly requestId: string;
  readonly count: number;
  readonly isPartial: boolean;
  readonly remainingQuantity: number;
};

export type BatchDispatchFailure = {
  readonly requestId: string;
  readonly reason: string;
};

export type BatchDispatchOutcome = {
  readonly succeeded: readonly BatchDispatchSuccess[];
  readonly failed: readonly BatchDispatchFailure[];
};

export async function fulfillSuporteRequestsBatch(
  session: Session,
  entries: readonly BatchDispatchEntry[],
  transportInvoiceNumber?: string | null,
): Promise<BatchDispatchOutcome> {
  assertAuthorized(session, 'equipment:dispatch');
  assertAuthorized(session, 'equipment:stock-read');

  const check = validateBatchDispatchEntries(entries);
  if (!check.valid) throw new Error(check.error);

  const ordered = sortBatchDispatchEntries(entries);
  const succeeded: BatchDispatchSuccess[] = [];
  const failed: BatchDispatchFailure[] = [];

  for (const entry of ordered) {
    try {
      const outcome = await fulfillSuporteEquipmentRequest(session, {
        ...entry,
        ...(transportInvoiceNumber ? { transportInvoiceNumber } : {}),
      });
      succeeded.push({
        requestId: entry.requestId,
        count: outcome.count,
        isPartial: outcome.isPartial,
        remainingQuantity: outcome.remainingQuantity,
      });
    } catch (error) {
      failed.push({
        requestId: entry.requestId,
        reason: error instanceof Error ? error.message : 'Erro ao despachar pedido.',
      });
    }
  }

  return { succeeded, failed };
}
