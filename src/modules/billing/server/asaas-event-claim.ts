import type { TenantTransaction } from '@/server/tenant-transaction';
import type { AsaasEnvironment } from './integrator-asaas-http';

interface ClaimAsaasEventInput {
  readonly existingId?: string | null;
  readonly eventId: string;
  readonly eventType: string;
  readonly payloadHash: string;
  readonly organizationId?: string;
  readonly environment?: AsaasEnvironment;
}

async function reclaimEventById(
  tx: TenantTransaction,
  id: string,
  payloadHash: string,
): Promise<{ readonly id: string } | null> {
  const reclaimed = await tx.asaasEvent.updateMany({
    where: { id, OR: [{ outcome: null }, { outcome: 'ERROR' }] },
    data: { outcome: 'PROCESSING', processedAt: null, payloadHash },
  });
  return reclaimed.count === 1 ? { id } : null;
}

/**
 * Reclama atomicamente um evento Asaas sem abortar a transação PostgreSQL.
 * Usa `createMany({ skipDuplicates: true })` e re-tenta re-reclamar se o evento
 * concorrente tiver ficado em `null` ou `ERROR`.
 */
export async function claimAsaasEvent(
  tx: TenantTransaction,
  input: ClaimAsaasEventInput,
): Promise<{ readonly id: string } | null> {
  if (input.existingId && typeof tx.asaasEvent.updateMany === 'function') {
    return reclaimEventById(tx, input.existingId, input.payloadHash);
  }

  const inserted = await tx.asaasEvent.createMany({
    data: [
      {
        eventId: input.eventId,
        type: input.eventType,
        payloadHash: input.payloadHash,
        ...(input.organizationId ? { organizationId: input.organizationId } : {}),
        ...(input.environment ? { environment: input.environment } : {}),
      },
    ],
    skipDuplicates: true,
  });

  const row = await tx.asaasEvent.findUnique({
    where: { eventId: input.eventId },
    select: { id: true, outcome: true },
  });
  if (!row) return null;
  if (inserted.count === 1) return { id: row.id };
  if (row.outcome === null || row.outcome === 'ERROR') {
    return reclaimEventById(tx, row.id, input.payloadHash);
  }
  return null;
}
