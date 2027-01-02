import { executeSystemTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { OPERATIONAL_FEE_AMOUNT } from '@/modules/billing/domain/billing-rules';
import {
  isAsaasPaidStatus as domainIsAsaasPaidStatus,
  isAsaasRefundStatus,
} from '@/modules/billing/domain/asaas-status-rules';
import type { AsaasPaymentRecord } from './integrator-asaas-payment-client';
import { lockChargeForUpdate } from './charge-lock';
import { applySyncStatusTransition, type SyncChargeRow } from './integrator-asaas-sync-transition';

export function isAsaasPaidStatus(status: string): boolean {
  return domainIsAsaasPaidStatus(status);
}

async function recordFeeSafe(tx: TenantTransaction, organizationId: string, chargeId: string): Promise<void> {
  await tx.operationalFeeEntry.createMany({
    data: [{ organizationId, chargeId, kind: 'APURADA', amount: OPERATIONAL_FEE_AMOUNT, reason: 'Taxa operacional Asaas próprio do integrador.' }],
    skipDuplicates: true,
  });
}

async function applySyncPaid(tx: TenantTransaction, organizationId: string, charge: SyncChargeRow, payment: AsaasPaymentRecord, now: Date): Promise<'PAID' | 'UNCHANGED'> {
  const expectedCents = Math.round(Number(String(charge.totalAmount)) * 100);
  if (Math.round(payment.value * 100) < expectedCents) {
    await recordAudit(tx, null, organizationId, {
      action: 'AMOUNT_MISMATCH_INTEGRADOR_ASAAS_CHARGE', entityType: 'Charge', entityId: charge.id,
      after: { mismatch: true, source: 'ASAAS_SYNC' },
    });
    return 'UNCHANGED';
  }
  await lockChargeForUpdate(tx, charge.id);
  const updated = await tx.charge.updateMany({
    where: { id: charge.id, organizationId, status: { in: ['EMITIDA', 'VENCIDA'] } },
    data: { status: 'PAGA', paidAt: now, settlementSource: 'ASAAS_SYNC', lastSyncedAt: now },
  });
  if (updated.count === 0) return 'UNCHANGED';
  if (!charge.isSandbox) await recordFeeSafe(tx, organizationId, charge.id);
  await recordAudit(tx, null, organizationId, {
    action: 'SYNC_INTEGRADOR_ASAAS_CHARGE', entityType: 'Charge', entityId: charge.id,
    before: { status: charge.status }, after: { status: 'PAGA', settlementSource: 'ASAAS_SYNC' },
  });
  return 'PAID';
}

export async function applySyncedPaymentStatus(input: {
  readonly organizationId: string; readonly chargeId: string;
  readonly payment: AsaasPaymentRecord; readonly now: Date;
}): Promise<'PAID' | 'OVERDUE' | 'REFUNDED' | 'CANCELED' | 'UNCHANGED'> {
  return executeSystemTransaction(async (tx) => {
    const charge = await tx.charge.findFirst({
      where: { id: input.chargeId, organizationId: input.organizationId, channel: 'INTEGRADOR_ASAAS' },
      select: { id: true, status: true, totalAmount: true, settlementSource: true, isSandbox: true },
    });
    if (!charge) return 'UNCHANGED';
    const isOpen = charge.status === 'EMITIDA' || charge.status === 'VENCIDA';
    if (isOpen && domainIsAsaasPaidStatus(input.payment.status)) {
      return applySyncPaid(tx, input.organizationId, charge, input.payment, input.now);
    }
    if (charge.status === 'EMITIDA' && input.payment.status === 'OVERDUE') {
      return applySyncStatusTransition(tx, {
        organizationId: input.organizationId, charge, fromStatus: 'EMITIDA',
        data: { status: 'VENCIDA', lastSyncedAt: input.now }, action: 'MARK_INTEGRADOR_ASAAS_CHARGE_OVERDUE',
        nextStatus: 'OVERDUE', auditStatus: 'VENCIDA',
      });
    }
    const viaAsaas = charge.settlementSource === 'ASAAS_WEBHOOK' || charge.settlementSource === 'ASAAS_SYNC';
    if (charge.status === 'PAGA' && viaAsaas && isAsaasRefundStatus(input.payment.status)) {
      return applySyncStatusTransition(tx, {
        organizationId: input.organizationId, charge, fromStatus: 'PAGA',
        data: { status: 'ESTORNADA', paidAt: null, lastSyncedAt: input.now }, action: 'REFUND_INTEGRADOR_ASAAS_CHARGE',
        nextStatus: 'REFUNDED', auditStatus: 'ESTORNADA',
      });
    }
    if (isOpen && input.payment.deleted === true) {
      return applySyncStatusTransition(tx, {
        organizationId: input.organizationId, charge, fromStatus: ['EMITIDA', 'VENCIDA'],
        data: { status: 'CANCELADA', lastSyncedAt: input.now }, action: 'SYNC_INTEGRADOR_ASAAS_CHARGE',
        nextStatus: 'CANCELED', auditStatus: 'CANCELADA',
      });
    }
    await tx.charge.update({ where: { id: charge.id, organizationId: input.organizationId }, data: { lastSyncedAt: input.now } });
    return 'UNCHANGED';
  });
}
