import type { TenantTransaction } from '@/server/tenant-transaction';
import { isUniqueConstraintError } from '@/server/persistence-errors';
import type { AsaasEnvironment } from './integrator-asaas-http';

interface ClaimAsaasEventInput {
  readonly existingId?: string | null;
  readonly eventId: string;
  readonly eventType: string;
  readonly payloadHash: string;
  readonly organizationId?: string;
  readonly environment?: AsaasEnvironment;
}

/**
 * Reclama atomicamente um evento Asaas para processamento.
 * Se existir linha em `null` ou `ERROR`, re-reclama via `updateMany`;
 * caso contrário tenta `create` e trata corrida `P2002` como duplicata.
 */
export async function claimAsaasEvent(
  tx: TenantTransaction,
  input: ClaimAsaasEventInput,
): Promise<{ readonly id: string } | null> {
  if (input.existingId && typeof tx.asaasEvent.updateMany === 'function') {
    const reclaimed = await tx.asaasEvent.updateMany({
      where: {
        id: input.existingId,
        OR: [{ outcome: null }, { outcome: 'ERROR' }],
      },
      data: {
        outcome: 'PROCESSING',
        processedAt: null,
        payloadHash: input.payloadHash,
      },
    });
    return reclaimed.count === 1 ? { id: input.existingId } : null;
  }

  try {
    return await tx.asaasEvent.create({
      data: {
        eventId: input.eventId,
        type: input.eventType,
        payloadHash: input.payloadHash,
        ...(input.organizationId ? { organizationId: input.organizationId } : {}),
        ...(input.environment ? { environment: input.environment } : {}),
      },
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) return null;
    throw error;
  }
}
