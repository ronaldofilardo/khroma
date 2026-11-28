import { Prisma } from '@prisma/client';
import { createCorrelationId } from '@/lib/logger';
import type { TenantTransaction } from '@/server/tenant-transaction';

/**
 * Auditoria append-only com before/after (R-44, docs/ste-dev.md §3.4).
 * Fonte única do registro: todo módulo grava por aqui.
 * `actorId` nulo identifica ação do SISTEMA (webhook, avaliação preguiçosa).
 */

type AuditEntry = {
  readonly action: string;
  readonly entityType: string;
  readonly entityId: string;
  readonly before?: Record<string, unknown> | null;
  readonly after: Record<string, unknown>;
};

export async function recordAudit(
  tx: TenantTransaction,
  actorId: string | null,
  organizationId: string,
  entry: AuditEntry,
): Promise<void> {
  await tx.auditLog.create({
    data: {
      actorId,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      organizationId,
      correlationId: createCorrelationId(),
      before:
        entry.before === undefined
          ? undefined
          : entry.before === null
            ? Prisma.JsonNull
            : (entry.before as Prisma.InputJsonValue),
      after: entry.after as Prisma.InputJsonValue,
    },
  });
}
