import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { applyIntegratorAsaasStatusEvent } from './integrator-asaas-webhook-status';

const account = { id: 'acc-1', organizationId: 'org-1', environment: 'PRODUCTION' as const };
const now = new Date('2026-12-20T12:00:00.000Z');

function makeTx() {
  return {
    charge: { update: vi.fn().mockResolvedValue({}) },
    auditLog: { create: vi.fn().mockResolvedValue({}) },
  };
}

describe('applyIntegratorAsaasStatusEvent', () => {
  beforeEach(() => vi.clearAllMocks());

  it('PAYMENT_OVERDUE marca cobrança EMITIDA como VENCIDA', async () => {
    const tx = makeTx();
    const outcome = await applyIntegratorAsaasStatusEvent(
      tx as unknown as TenantTransaction, account,
      { id: 'c1', status: 'EMITIDA', settlementSource: null },
      'PAYMENT_OVERDUE', { id: 'p1', status: 'OVERDUE', value: 100 }, now,
    );
    expect(outcome).toBe('PROCESSED');
    expect(tx.charge.update).toHaveBeenCalledWith(expect.objectContaining({ data: { status: 'VENCIDA', lastSyncedAt: now } }));
  });

  it('PAYMENT_RESTORED reabre CANCELADA para EMITIDA', async () => {
    const tx = makeTx();
    const outcome = await applyIntegratorAsaasStatusEvent(
      tx as unknown as TenantTransaction, account,
      { id: 'c1', status: 'CANCELADA', settlementSource: null },
      'PAYMENT_RESTORED', { id: 'p1', status: 'PENDING', value: 100, deleted: false }, now,
    );
    expect(outcome).toBe('PROCESSED');
    expect(tx.charge.update).toHaveBeenCalledWith(expect.objectContaining({ data: { status: 'EMITIDA', lastSyncedAt: now } }));
  });

  it('PAYMENT_RESTORED ignora cobrança ESTORNADA (protege unique OperationalFeeEntry)', async () => {
    const tx = makeTx();
    const outcome = await applyIntegratorAsaasStatusEvent(
      tx as unknown as TenantTransaction, account,
      { id: 'c1', status: 'ESTORNADA', settlementSource: 'ASAAS_WEBHOOK' },
      'PAYMENT_RESTORED', { id: 'p1', status: 'PENDING', value: 100 }, now,
    );
    expect(outcome).toBe('IGNORED');
    expect(tx.charge.update).not.toHaveBeenCalled();
  });

  it('PAYMENT_RECEIVED_IN_CASH_UNDONE reverte PAGA via Asaas para VENCIDA se já passou do vencimento', async () => {
    const tx = makeTx();
    const outcome = await applyIntegratorAsaasStatusEvent(
      tx as unknown as TenantTransaction, account,
      { id: 'c1', status: 'PAGA', settlementSource: 'ASAAS_WEBHOOK', dueDate: new Date('2026-12-01T12:00:00.000Z') },
      'PAYMENT_RECEIVED_IN_CASH_UNDONE', { id: 'p1', status: 'OVERDUE', value: 100 }, now,
    );
    expect(outcome).toBe('PROCESSED');
    expect(tx.charge.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { status: 'VENCIDA', paidAt: null, settlementSource: null, lastSyncedAt: now } }),
    );
  });
});
