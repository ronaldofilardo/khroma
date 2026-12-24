import { executeSystemTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { OPERATIONAL_FEE_AMOUNT } from '@/modules/billing/domain/billing-rules';
import {
  isAsaasPaidStatus as domainIsAsaasPaidStatus,
  isAsaasRefundStatus,
} from '@/modules/billing/domain/asaas-status-rules';
import type { AsaasPaymentRecord } from './integrator-asaas-payment-client';
import { lockChargeForUpdate } from './charge-lock';

export function isAsaasPaidStatus(status: string): boolean {
  return domainIsAsaasPaidStatus(status);
}

type SyncChargeRow = {
  readonly id: string; readonly status: string; readonly totalAmount: unknown;
  readonly settlementSource: string | null; readonly isSandbox: boolean;
};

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
  await tx.charge.update({
    where: { id: charge.id, organizationId, status: charge.status as 'EMITIDA' | 'VENCIDA' },
    data: { status: 'PAGA', paidAt: now, settlementSource: 'ASAAS_SYNC', lastSyncedAt: now },
  });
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
      await lockChargeForUpdate(tx, charge.id);
      await tx.charge.update({ where: { id: charge.id, organizationId: input.organizationId, status: 'EMITIDA' }, data: { status: 'VENCIDA', lastSyncedAt: input.now } });
      await recordAudit(tx, null, input.organizationId, {
        action: 'MARK_INTEGRADOR_ASAAS_CHARGE_OVERDUE', entityType: 'Charge', entityId: charge.id,
        before: { status: charge.status }, after: { status: 'VENCIDA', source: 'ASAAS_SYNC' },
      });
      return 'OVERDUE';
    }
    const viaAsaas = charge.settlementSource === 'ASAAS_WEBHOOK' || charge.settlementSource === 'ASAAS_SYNC';
    if (charge.status === 'PAGA' && viaAsaas && isAsaasRefundStatus(input.payment.status)) {
      // Decisão de negócio confirmada (24/12/2026): sem ESTORNO (-R$ 2,00) no INTEGRADOR_ASAAS.
      await lockChargeForUpdate(tx, charge.id);
      await tx.charge.update({ where: { id: charge.id, organizationId: input.organizationId, status: 'PAGA' }, data: { status: 'ESTORNADA', paidAt: null, lastSyncedAt: input.now } });
      await recordAudit(tx, null, input.organizationId, {
        action: 'REFUND_INTEGRADOR_ASAAS_CHARGE', entityType: 'Charge', entityId: charge.id,
        before: { status: charge.status }, after: { status: 'ESTORNADA', source: 'ASAAS_SYNC' },
      });
      return 'REFUNDED';
    }
    if (isOpen && input.payment.deleted === true) {
      await lockChargeForUpdate(tx, charge.id);
      await tx.charge.update({ where: { id: charge.id, organizationId: input.organizationId, status: charge.status as 'EMITIDA' | 'VENCIDA' }, data: { status: 'CANCELADA', lastSyncedAt: input.now } });
      await recordAudit(tx, null, input.organizationId, {
        action: 'SYNC_INTEGRADOR_ASAAS_CHARGE', entityType: 'Charge', entityId: charge.id,
        before: { status: charge.status }, after: { status: 'CANCELADA', source: 'ASAAS_SYNC' },
      });
      return 'CANCELED';
    }
    await tx.charge.update({ where: { id: charge.id, organizationId: input.organizationId }, data: { lastSyncedAt: input.now } });
    return 'UNCHANGED';
  });
}
