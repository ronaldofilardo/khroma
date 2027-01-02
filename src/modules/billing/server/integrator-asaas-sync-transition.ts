import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { lockChargeForUpdate } from './charge-lock';

export type SyncChargeRow = {
  readonly id: string;
  readonly status: string;
  readonly totalAmount: unknown;
  readonly settlementSource: string | null;
  readonly isSandbox: boolean;
};

/**
 * Aplica transição condicional de status no sync Asaas sob lock de linha.
 * Retorna `UNCHANGED` quando um webhook concorrente já mudou o status.
 */
export async function applySyncStatusTransition(
  tx: TenantTransaction,
  params: {
    readonly organizationId: string;
    readonly charge: SyncChargeRow;
    readonly fromStatus: 'EMITIDA' | 'PAGA' | readonly ('EMITIDA' | 'VENCIDA')[];
    readonly data: Record<string, unknown>;
    readonly action: string;
    readonly nextStatus: 'OVERDUE' | 'REFUNDED' | 'CANCELED';
    readonly auditStatus: string;
  },
): Promise<'OVERDUE' | 'REFUNDED' | 'CANCELED' | 'UNCHANGED'> {
  await lockChargeForUpdate(tx, params.charge.id);
  const whereStatus = Array.isArray(params.fromStatus) ? { in: [...params.fromStatus] } : params.fromStatus;
  const updated = await tx.charge.updateMany({
    where: { id: params.charge.id, organizationId: params.organizationId, status: whereStatus as 'EMITIDA' | 'PAGA' },
    data: params.data,
  });
  if (updated.count === 0) return 'UNCHANGED';
  await recordAudit(tx, null, params.organizationId, {
    action: params.action,
    entityType: 'Charge',
    entityId: params.charge.id,
    before: { status: params.charge.status },
    after: { status: params.auditStatus, source: 'ASAAS_SYNC' },
  });
  return params.nextStatus;
}
