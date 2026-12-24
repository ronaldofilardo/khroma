import { ValidationError } from '@/server/errors';
import { assertAuthorized } from '@/server/authorize';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import {
  sortBatchDispatchEntries,
  validateBatchDispatchEntries,
  type BatchDispatchEntry,
} from '../domain/batch-dispatch-rules';
import { fulfillSuporteEquipmentRequest } from './equipment-suporte-dispatch-service';

type BatchDispatchSuccess = {
  readonly requestId: string;
  readonly count: number;
  readonly isPartial: boolean;
  readonly remainingQuantity: number;
};

type BatchDispatchFailure = {
  readonly requestId: string;
  readonly reason: string;
};

type BatchDispatchOutcome = {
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
  if (!check.valid) throw new ValidationError(check.error ?? 'Despacho em lote inválido.');

  if (transportInvoiceNumber?.trim()) {
    await assertSingleBatchRecipient(session, entries);
  }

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

async function assertSingleBatchRecipient(
  session: Session,
  entries: readonly BatchDispatchEntry[],
): Promise<void> {
  const requestIds = entries.map((entry) => entry.requestId);
  const rows = await executeTenantTransaction(session, 'equipment:stock-read', (tx) =>
    tx.equipmentRequest.findMany({
      where: { id: { in: requestIds }, deletedAt: null },
      select: { requesterOrgId: true },
    }),
  );
  const recipients = new Set(rows.map((row) => row.requesterOrgId));
  if (recipients.size > 1) {
    throw new ValidationError('Não é possível usar a mesma NF de remessa para destinatários diferentes no mesmo lote.');
  }
}
