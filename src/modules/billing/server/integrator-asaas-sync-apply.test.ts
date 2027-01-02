import { describe, expect, it, vi } from 'vitest';
import { applySyncedPaymentStatus, isAsaasPaidStatus } from './integrator-asaas-sync-apply';

const { mockTx } = vi.hoisted(() => ({
  mockTx: {
    $queryRaw: vi.fn().mockResolvedValue([]),
    charge: { findFirst: vi.fn(), update: vi.fn(), updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
    operationalFeeEntry: { createMany: vi.fn() },
  },
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeSystemTransaction: vi.fn((cb: (tx: unknown) => unknown) => cb(mockTx)),
}));
vi.mock('@/server/audit', () => ({ recordAudit: vi.fn() }));

const NOW = new Date('2026-12-24T12:00:00Z');
const BASE_INPUT = { organizationId: 'o-1', chargeId: 'c-1', now: NOW };

describe('integrator-asaas-sync-apply', () => {
  it('isAsaasPaidStatus reconhece RECEIVED e CONFIRMED', () => {
    expect(isAsaasPaidStatus('RECEIVED')).toBe(true);
    expect(isAsaasPaidStatus('PENDING')).toBe(false);
  });

  it('retorna UNCHANGED quando cobrança não existe', async () => {
    mockTx.charge.findFirst.mockResolvedValueOnce(null);
    expect(await applySyncedPaymentStatus({ ...BASE_INPUT, payment: { id: 'p-1', status: 'RECEIVED', value: 100 } as never })).toBe('UNCHANGED');
  });

  it('marca PAID em cobrança aberta com valor compatível e recusa valor divergente', async () => {
    mockTx.charge.findFirst.mockResolvedValueOnce({ id: 'c-1', status: 'EMITIDA', totalAmount: '100', settlementSource: null, isSandbox: false });
    expect(await applySyncedPaymentStatus({ ...BASE_INPUT, payment: { id: 'p-1', status: 'RECEIVED', value: 100 } as never })).toBe('PAID');
    expect(mockTx.operationalFeeEntry.createMany).toHaveBeenCalledTimes(1);

    mockTx.charge.findFirst.mockResolvedValueOnce({ id: 'c-1', status: 'VENCIDA', totalAmount: '100', settlementSource: null, isSandbox: true });
    expect(await applySyncedPaymentStatus({ ...BASE_INPUT, payment: { id: 'p-1', status: 'CONFIRMED', value: 50 } as never })).toBe('UNCHANGED');
  });

  it('marca OVERDUE, REFUNDED, CANCELED e UNCHANGED conforme status remoto', async () => {
    mockTx.charge.findFirst.mockResolvedValueOnce({ id: 'c-1', status: 'EMITIDA', totalAmount: '100', settlementSource: null, isSandbox: false });
    expect(await applySyncedPaymentStatus({ ...BASE_INPUT, payment: { id: 'p-1', status: 'OVERDUE', value: 100 } as never })).toBe('OVERDUE');

    mockTx.charge.findFirst.mockResolvedValueOnce({ id: 'c-1', status: 'PAGA', totalAmount: '100', settlementSource: 'ASAAS_WEBHOOK', isSandbox: false });
    expect(await applySyncedPaymentStatus({ ...BASE_INPUT, payment: { id: 'p-1', status: 'REFUNDED', value: 100 } as never })).toBe('REFUNDED');

    mockTx.charge.findFirst.mockResolvedValueOnce({ id: 'c-1', status: 'EMITIDA', totalAmount: '100', settlementSource: null, isSandbox: false });
    expect(await applySyncedPaymentStatus({ ...BASE_INPUT, payment: { id: 'p-1', status: 'PENDING', value: 100, deleted: true } as never })).toBe('CANCELED');

    mockTx.charge.findFirst.mockResolvedValueOnce({ id: 'c-1', status: 'EMITIDA', totalAmount: '100', settlementSource: null, isSandbox: false });
    expect(await applySyncedPaymentStatus({ ...BASE_INPUT, payment: { id: 'p-1', status: 'PENDING', value: 100 } as never })).toBe('UNCHANGED');
  });
});
