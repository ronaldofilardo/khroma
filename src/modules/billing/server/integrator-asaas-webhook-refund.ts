import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import type { AsaasPaymentRecord } from './integrator-asaas-payment-client';
import type { WebhookAccountContext } from './integrator-asaas-webhook-transitions';

const REFUND_STATUSES = new Set(['REFUNDED', 'CHARGEBACK_REQUESTED', 'CHARGEBACK_DISPUTE']);

type ChargeRow = {
  readonly id: string;
  readonly status: string;
  readonly settlementSource: string | null;
};

export async function applyIntegratorAsaasRefundOrDelete(
  tx: TenantTransaction,
  account: WebhookAccountContext,
  charge: ChargeRow,
  eventType: string,
  payment: AsaasPaymentRecord,
  now: Date,
): Promise<string> {
  if (eventType === 'PAYMENT_REFUNDED' || eventType === 'PAYMENT_CHARGEBACK_REQUESTED') {
    const eligible =
      charge.status === 'PAGA' &&
      (charge.settlementSource === 'ASAAS_WEBHOOK' || charge.settlementSource === 'ASAAS_SYNC');
    if (!eligible || !REFUND_STATUSES.has(payment.status)) return 'IGNORED';
    await tx.charge.update({
      where: { id: charge.id, organizationId: account.organizationId },
      data: { status: 'ESTORNADA', lastSyncedAt: now },
    });
    await recordAudit(tx, null, account.organizationId, {
      action: 'REFUND_INTEGRADOR_ASAAS_CHARGE',
      entityType: 'Charge',
      entityId: charge.id,
      before: { status: charge.status },
      after: { status: 'ESTORNADA', eventType },
    });
    return 'PROCESSED';
  }

  if (eventType === 'PAYMENT_DELETED') {
    if ((charge.status !== 'EMITIDA' && charge.status !== 'VENCIDA') || payment.deleted !== true) {
      return 'IGNORED';
    }
    await tx.charge.update({
      where: { id: charge.id, organizationId: account.organizationId },
      data: { status: 'CANCELADA', lastSyncedAt: now },
    });
    await recordAudit(tx, null, account.organizationId, {
      action: 'SYNC_INTEGRADOR_ASAAS_CHARGE',
      entityType: 'Charge',
      entityId: charge.id,
      before: { status: charge.status },
      after: { status: 'CANCELADA', eventType },
    });
    return 'PROCESSED';
  }

  return 'IGNORED';
}
