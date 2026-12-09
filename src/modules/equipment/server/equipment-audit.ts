import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';

type EquipmentAuditEntry = {
  readonly action: string;
  readonly entityType: string;
  readonly entityId: string;
  readonly before?: Record<string, unknown> | null;
  readonly after: Record<string, unknown>;
};

export async function recordEquipmentAudit(
  tx: TenantTransaction,
  session: Session,
  entry: EquipmentAuditEntry,
): Promise<void> {
  if (typeof tx.auditLog?.create !== 'function') return;
  await recordAudit(tx, session.userId, session.organizationId, entry);
}
