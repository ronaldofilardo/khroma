import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Prisma } from '@prisma/client';
import { UnauthorizedError } from '@/server/errors';
import { AsaasApiError } from './integrator-asaas-http';

const txMock = {
  integratorAsaasAccount: { findUnique: vi.fn(), update: vi.fn() },
  asaasEvent: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
  charge: { findFirst: vi.fn(), update: vi.fn() },
  operationalFeeEntry: { createMany: vi.fn() },
  auditLog: { create: vi.fn() },
};

const getPaymentMock = vi.hoisted(() => vi.fn());

vi.mock('@/server/tenant-transaction', () => ({
  executeSystemTransaction: vi.fn((fn: (tx: typeof txMock) => unknown) => fn(txMock)),
}));
vi.mock('@/lib/encrypt', () => ({
  decryptField: vi.fn((stored: string) => stored.replace(/^enc:/, '')),
}));
vi.mock('./integrator-asaas-payment-client', () => ({ getPayment: getPaymentMock }));

import { processIntegratorAsaasWebhook } from './integrator-asaas-webhook-service';

const ORG_ID = '22222222-2222-4222-8222-222222222222';
const TOKEN = 'tok_0123456789abcdef0123456789abcdef';
const makeBody = (event: string, id = 'evt_1', paymentId = 'pay_1') =>
  JSON.stringify({ id, event, payment: { id: paymentId } });

describe('integrator-asaas-webhook-service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    txMock.integratorAsaasAccount.findUnique.mockResolvedValue({
      id: 'acc_1', organizationId: ORG_ID, environment: 'PRODUCTION',
      apiKeyEncrypted: 'enc:api_key', webhookTokenEncrypted: `enc:${TOKEN}`, deletedAt: null,
    });
    txMock.asaasEvent.findUnique.mockResolvedValue(null);
    txMock.asaasEvent.create.mockResolvedValue({ id: 'ae_1' });
    txMock.charge.findFirst.mockResolvedValue({
      id: 'chg_1', status: 'EMITIDA', totalAmount: 100, settlementSource: null, isSandbox: false,
    });
    txMock.operationalFeeEntry.createMany.mockResolvedValue({ count: 1 });
  });

  it('rejeita token inválido com UnauthorizedError', async () => {
    await expect(
      processIntegratorAsaasWebhook({ slug: 'slug-1234567890123456', accessToken: 'wrong', rawBody: makeBody('PAYMENT_RECEIVED') }),
    ).rejects.toThrow(UnauthorizedError);
    expect(getPaymentMock).not.toHaveBeenCalled();
  });

  it('propaga AsaasApiError transitório sem gravar AsaasEvent (permite 503 retry)', async () => {
    getPaymentMock.mockRejectedValue(new AsaasApiError('timeout', 503, true));
    await expect(
      processIntegratorAsaasWebhook({ slug: 'slug-1234567890123456', accessToken: TOKEN, rawBody: makeBody('PAYMENT_RECEIVED') }),
    ).rejects.toMatchObject({ isTransient: true });
    expect(txMock.asaasEvent.create).not.toHaveBeenCalled();
  });

  it('retorna DUPLICATE em corrida concorrente (P2002)', async () => {
    getPaymentMock.mockResolvedValue({ id: 'pay_1', status: 'CONFIRMED', value: 100 });
    txMock.asaasEvent.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Unique constraint', { code: 'P2002', clientVersion: '5.17.0' }),
    );
    const res = await processIntegratorAsaasWebhook({ slug: 'slug-1234567890123456', accessToken: TOKEN, rawBody: makeBody('PAYMENT_CONFIRMED') });
    expect(res.outcome).toBe('DUPLICATE');
  });

  it('confirma Pix teste khroma_test sem criar Charge nem taxa', async () => {
    getPaymentMock.mockResolvedValue({ id: 'pay_t', status: 'RECEIVED', value: 5, externalReference: 'khroma_test:acc_1' });
    const res = await processIntegratorAsaasWebhook({ slug: 'slug-1234567890123456', accessToken: TOKEN, rawBody: makeBody('PAYMENT_RECEIVED', 'evt_t', 'pay_t') });
    expect(res.outcome).toBe('TEST_CONFIRMED');
    expect(txMock.operationalFeeEntry.createMany).not.toHaveBeenCalled();
  });

  it('aceita paidValue > totalAmount (juros/multa), cria taxa via createMany e omite valor no AuditLog', async () => {
    getPaymentMock.mockResolvedValue({ id: 'pay_1', status: 'CONFIRMED', value: 108.5 });
    const res = await processIntegratorAsaasWebhook({ slug: 'slug-1234567890123456', accessToken: TOKEN, rawBody: makeBody('PAYMENT_CONFIRMED') });
    expect(res.outcome).toBe('PROCESSED');
    expect(txMock.operationalFeeEntry.createMany).toHaveBeenCalledWith(expect.objectContaining({ skipDuplicates: true }));
    expect(JSON.stringify(txMock.auditLog.create.mock.calls[0]?.[0]?.data)).not.toContain('108.5');
  });

  it('não cria OperationalFeeEntry quando isSandbox === true', async () => {
    txMock.charge.findFirst.mockResolvedValue({ id: 'chg_1', status: 'EMITIDA', totalAmount: 100, settlementSource: null, isSandbox: true });
    getPaymentMock.mockResolvedValue({ id: 'pay_1', status: 'RECEIVED', value: 100 });
    const res = await processIntegratorAsaasWebhook({ slug: 'slug-1234567890123456', accessToken: TOKEN, rawBody: makeBody('PAYMENT_RECEIVED') });
    expect(res.outcome).toBe('PROCESSED');
    expect(txMock.operationalFeeEntry.createMany).not.toHaveBeenCalled();
  });

  it('registra AMOUNT_MISMATCH_INTEGRADOR_ASAAS_CHARGE sem expor expected/paid', async () => {
    getPaymentMock.mockResolvedValue({ id: 'pay_1', status: 'RECEIVED', value: 90 });
    const res = await processIntegratorAsaasWebhook({ slug: 'slug-1234567890123456', accessToken: TOKEN, rawBody: makeBody('PAYMENT_RECEIVED') });
    expect(res.outcome).toBe('AMOUNT_MISMATCH');
    expect(txMock.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'AMOUNT_MISMATCH_INTEGRADOR_ASAAS_CHARGE', after: { mismatch: true, asaasChargeId: 'pay_1' } }),
    });
  });

  it('PAYMENT_RECEIVED ignora parcela já CANCELADA ou ESTORNADA', async () => {
    txMock.charge.findFirst.mockResolvedValue({ id: 'chg_1', status: 'CANCELADA', totalAmount: 100, settlementSource: null, isSandbox: false });
    getPaymentMock.mockResolvedValue({ id: 'pay_1', status: 'RECEIVED', value: 100 });
    const res = await processIntegratorAsaasWebhook({ slug: 'slug-1234567890123456', accessToken: TOKEN, rawBody: makeBody('PAYMENT_RECEIVED', 'evt_c') });
    expect(res.outcome).toBe('IGNORED');
    expect(txMock.charge.update).not.toHaveBeenCalled();
  });

  it('PAYMENT_REFUNDED marca ESTORNADA sem criar ESTORNO de taxa', async () => {
    txMock.charge.findFirst.mockResolvedValue({ id: 'chg_1', status: 'PAGA', totalAmount: 100, settlementSource: 'ASAAS_WEBHOOK', isSandbox: false });
    getPaymentMock.mockResolvedValue({ id: 'pay_1', status: 'REFUNDED', value: 100 });
    const res = await processIntegratorAsaasWebhook({ slug: 'slug-1234567890123456', accessToken: TOKEN, rawBody: makeBody('PAYMENT_REFUNDED', 'evt_r') });
    expect(res.outcome).toBe('PROCESSED');
    expect(txMock.operationalFeeEntry.createMany).not.toHaveBeenCalled();
  });

  it('PAYMENT_DELETED ignora baixa MANUAL e cancela apenas EMITIDA/VENCIDA', async () => {
    txMock.charge.findFirst.mockResolvedValue({ id: 'chg_1', status: 'PAGA', totalAmount: 100, settlementSource: 'MANUAL', isSandbox: false });
    getPaymentMock.mockResolvedValue({ id: 'pay_1', status: 'PENDING', value: 100, deleted: true });
    const ignored = await processIntegratorAsaasWebhook({ slug: 'slug-1234567890123456', accessToken: TOKEN, rawBody: makeBody('PAYMENT_DELETED', 'evt_d1') });
    expect(ignored.outcome).toBe('IGNORED');

    txMock.charge.findFirst.mockResolvedValue({ id: 'chg_1', status: 'EMITIDA', totalAmount: 100, settlementSource: null, isSandbox: false });
    const canceled = await processIntegratorAsaasWebhook({ slug: 'slug-1234567890123456', accessToken: TOKEN, rawBody: makeBody('PAYMENT_DELETED', 'evt_d2') });
    expect(canceled.outcome).toBe('PROCESSED');
  });
});
