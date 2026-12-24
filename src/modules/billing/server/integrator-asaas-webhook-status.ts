import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import type { AsaasPaymentRecord } from './integrator-asaas-payment-client';
import type { WebhookAccountContext } from './integrator-asaas-webhook-transitions';
import { lockChargeForUpdate } from './charge-lock';

type ChargeStatusRow = {
  readonly id: string;
  readonly status: string;
  readonly settlementSource: string | null;
  readonly dueDate?: Date | null;
};

/**
 * Transições de status complementares no webhook dedicado do integrador:
 * - PAYMENT_OVERDUE: EMITIDA -> VENCIDA;
 * - PAYMENT_RESTORED: apenas CANCELADA -> EMITIDA (nunca ESTORNADA, por @@unique em OperationalFeeEntry);
 * - PAYMENT_RECEIVED_IN_CASH_UNDONE: PAGA via Asaas -> EMITIDA/VENCIDA (sem estornar taxa — Decisão 1.B).
 */
export async function applyIntegratorAsaasStatusEvent(
  tx: TenantTransaction,
  account: WebhookAccountContext,
  charge: ChargeStatusRow,
  eventType: string,
  payment: AsaasPaymentRecord,
  now: Date,
): Promise<string> {
  if (eventType === 'PAYMENT_OVERDUE') {
    if (charge.status !== 'EMITIDA' || payment.status !== 'OVERDUE') return 'IGNORED';
    await lockChargeForUpdate(tx, charge.id);
    await tx.charge.update({
      where: { id: charge.id, organizationId: account.organizationId, status: 'EMITIDA' },
      data: { status: 'VENCIDA', lastSyncedAt: now },
    });
    await recordAudit(tx, null, account.organizationId, {
      action: 'MARK_INTEGRADOR_ASAAS_CHARGE_OVERDUE',
      entityType: 'Charge',
      entityId: charge.id,
      before: { status: charge.status },
      after: { status: 'VENCIDA', eventType },
    });
    return 'PROCESSED';
  }

  if (eventType === 'PAYMENT_RESTORED') {
    if (charge.status !== 'CANCELADA' || payment.deleted === true) return 'IGNORED';
    await lockChargeForUpdate(tx, charge.id);
    await tx.charge.update({
      where: { id: charge.id, organizationId: account.organizationId, status: 'CANCELADA' },
      data: { status: 'EMITIDA', lastSyncedAt: now },
    });
    await recordAudit(tx, null, account.organizationId, {
      action: 'RESTORE_INTEGRADOR_ASAAS_CHARGE',
      entityType: 'Charge',
      entityId: charge.id,
      before: { status: charge.status },
      after: { status: 'EMITIDA', eventType },
    });
    return 'PROCESSED';
  }

  if (eventType === 'PAYMENT_RECEIVED_IN_CASH_UNDONE') {
    const viaAsaas = charge.settlementSource === 'ASAAS_WEBHOOK' || charge.settlementSource === 'ASAAS_SYNC';
    if (charge.status !== 'PAGA' || !viaAsaas) return 'IGNORED';
    const nextStatus = charge.dueDate && charge.dueDate.getTime() < now.getTime() ? 'VENCIDA' : 'EMITIDA';
    await lockChargeForUpdate(tx, charge.id);
    await tx.charge.update({
      where: { id: charge.id, organizationId: account.organizationId, status: 'PAGA' },
      data: { status: nextStatus, paidAt: null, settlementSource: null, lastSyncedAt: now },
    });
    await recordAudit(tx, null, account.organizationId, {
      action: 'UNDO_CASH_INTEGRADOR_ASAAS_CHARGE',
      entityType: 'Charge',
      entityId: charge.id,
      before: { status: charge.status },
      after: { status: nextStatus, eventType },
    });
    return 'PROCESSED';
  }

  return 'IGNORED';
}
