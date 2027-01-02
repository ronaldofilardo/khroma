import { describe, expect, it, vi } from 'vitest';
import { applyAsaasEvent } from './asaas-webhook-service';

const verifyMock = vi.hoisted(() => vi.fn());
const applyPayMock = vi.hoisted(() => vi.fn());
const applyDelMock = vi.hoisted(() => vi.fn());
const claimMock = vi.hoisted(() => vi.fn());
const notifyAnomMock = vi.hoisted(() => vi.fn());
const notifyOverdueMock = vi.hoisted(() => vi.fn());

const { mockTx } = vi.hoisted(() => ({
  mockTx: {
    asaasEvent: { findUnique: vi.fn(), upsert: vi.fn(), update: vi.fn() },
    charge: { findUnique: vi.fn(), update: vi.fn(), updateMany: vi.fn(async () => ({ count: 1 })) },
    closingReport: { findUnique: vi.fn(), update: vi.fn(), updateMany: vi.fn(async () => ({ count: 1 })) },
  },
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeSystemTransaction: vi.fn((cb: (tx: unknown) => unknown) => cb(mockTx)),
}));
vi.mock('@/modules/billing/server/asaas-fetch-back', () => ({ verifyAsaasPayment: verifyMock }));
vi.mock('./asaas-payment-application-service', () => ({ applyPayment: applyPayMock }));
vi.mock('./asaas-refund-application-service', () => ({ applyPaymentDeletion: applyDelMock }));
vi.mock('./asaas-event-claim', () => ({ claimAsaasEvent: claimMock }));
vi.mock('@/server/audit', () => ({ recordAudit: vi.fn() }));
vi.mock('./billing-asaas-notifications', () => ({
  notifyAsaasEventAnomaly: notifyAnomMock,
  notifyClosingReportOverdue: notifyOverdueMock,
}));

describe('asaas-webhook-service (extra branches)', () => {
  it('retorna DUPLICATE quando evento já tem outcome terminal ou claim retorna null', async () => {
    mockTx.asaasEvent.findUnique.mockResolvedValueOnce({ id: 'e-1', outcome: 'PROCESSED' });
    expect(await applyAsaasEvent({ id: 'evt_0001', event: 'PAYMENT_OVERDUE', payment: { id: 'p-1', value: 100 } })).toEqual({ outcome: 'DUPLICATE' });

    mockTx.asaasEvent.findUnique.mockResolvedValueOnce(null);
    claimMock.mockResolvedValueOnce(null);
    expect(await applyAsaasEvent({ id: 'evt_0002', event: 'PAYMENT_OVERDUE', payment: { id: 'p-1', value: 100 } })).toEqual({ outcome: 'DUPLICATE' });
  });

  it('trata PAYMENT_OVERDUE em charge, closingReport e NOT_FOUND', async () => {
    mockTx.asaasEvent.findUnique.mockResolvedValueOnce(null);
    claimMock.mockResolvedValueOnce({ id: 'row-1' });
    mockTx.charge.findUnique.mockResolvedValueOnce({ id: 'c-1', organizationId: 'o-1', channel: 'DIRETO', status: 'EMITIDA' });
    expect(await applyAsaasEvent({ id: 'evt_0003', event: 'PAYMENT_OVERDUE', payment: { id: 'p-1', value: 100 } })).toEqual({ outcome: 'PROCESSED' });

    mockTx.asaasEvent.findUnique.mockResolvedValueOnce(null);
    claimMock.mockResolvedValueOnce({ id: 'row-2' });
    mockTx.charge.findUnique.mockResolvedValueOnce(null);
    mockTx.closingReport.findUnique.mockResolvedValueOnce({ id: 'r-1', organizationId: 'o-1', status: 'AGUARDANDO_PAGAMENTO' });
    expect(await applyAsaasEvent({ id: 'evt_0004', event: 'PAYMENT_OVERDUE', payment: { id: 'p-2', value: 100 } })).toEqual({ outcome: 'PROCESSED' });

    mockTx.asaasEvent.findUnique.mockResolvedValueOnce(null);
    claimMock.mockResolvedValueOnce({ id: 'row-3' });
    mockTx.charge.findUnique.mockResolvedValueOnce(null);
    mockTx.closingReport.findUnique.mockResolvedValueOnce(null);
    expect(await applyAsaasEvent({ id: 'evt_0005', event: 'PAYMENT_OVERDUE', payment: { id: 'p-3', value: 100 } })).toEqual({ outcome: 'NOT_FOUND' });
  });

  it('notifica anomalia em VERIFICATION_FAILED e grava ERROR quando lança exceção', async () => {
    mockTx.asaasEvent.findUnique.mockResolvedValueOnce(null);
    verifyMock.mockResolvedValueOnce({ confirmed: false });
    claimMock.mockResolvedValueOnce({ id: 'row-4' });
    expect(await applyAsaasEvent({ id: 'evt_0006', event: 'PAYMENT_RECEIVED', payment: { id: 'p-4', value: 100 } })).toEqual({ outcome: 'VERIFICATION_FAILED' });
    expect(notifyAnomMock).toHaveBeenCalledTimes(1);

    mockTx.asaasEvent.findUnique.mockResolvedValueOnce(null);
    claimMock.mockRejectedValueOnce(new Error('db fail'));
    await expect(applyAsaasEvent({ id: 'evt_0007', event: 'PAYMENT_DELETED', payment: { id: 'p-5', value: 100 } })).rejects.toThrow('db fail');
    expect(mockTx.asaasEvent.upsert).toHaveBeenCalledTimes(1);
  });
});
