import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { ConflictError } from '@/server/errors';

/** Encerra fechamento sem boleto quando o saldo líquido após contestações é zero (G3). */
export async function emitZeroBalanceClosingReport(
  tx: TenantTransaction,
  params: {
    readonly reportId: string;
    readonly organizationId: string;
    readonly previousStatus: string;
    readonly total: number;
    readonly excludedAmount: number;
    readonly openDisputes: number;
    readonly actorUserId: string;
    readonly now: Date;
    readonly acceptStamp: { readonly acceptedAt?: Date; readonly acceptedBy?: string };
  },
) {
  const targetStatus = params.openDisputes > 0 ? 'AGUARDANDO_RESOLUCAO' : 'QUITADO';
  const data = {
    status: targetStatus,
    heldAmount: params.excludedAmount,
    asaasChargeId: null,
    ...(targetStatus === 'QUITADO' ? { paidAt: params.now } : {}),
    ...params.acceptStamp,
  } as const;
  const result = await tx.closingReport.updateMany({
    where: { id: params.reportId, status: 'GERADO' },
    data,
  });
  if (result.count !== 1) {
    throw new ConflictError('Fechamento já emitido ou substituído.');
  }
  await recordAudit(tx, params.actorUserId, params.organizationId, {
    action: 'EMIT_CLOSING_REPORT',
    entityType: 'ClosingReport',
    entityId: params.reportId,
    before: { status: params.previousStatus },
    after: {
      status: targetStatus,
      total: params.total,
      excludedAmount: params.excludedAmount,
      chargedAmount: 0,
    },
  });
  return { id: params.reportId, ...data };
}
