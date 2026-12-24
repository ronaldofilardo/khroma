import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { ConflictError, ValidationError } from '@/server/errors';

const txMock = {
  integratorAsaasAccount: { findUnique: vi.fn() },
  integratorAsaasCustomer: { findUnique: vi.fn(), upsert: vi.fn() },
  organization: { findUnique: vi.fn() },
  consumerAccount: { findFirst: vi.fn() },
  charge: { findFirst: vi.fn(), create: vi.fn(), update: vi.fn() },
  auditLog: { create: vi.fn() },
};

const clientMocks = vi.hoisted(() => ({
  createCustomer: vi.fn(),
  createPayment: vi.fn(),
  findPaymentsByReference: vi.fn(),
  deletePayment: vi.fn(),
  getPayment: vi.fn(),
}));
const loadFaturableMock = vi.hoisted(() => vi.fn());

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s: Session, _p: string, fn: (tx: typeof txMock) => unknown) => fn(txMock)),
  executeSystemTransaction: vi.fn((fn: (tx: typeof txMock) => unknown) => fn(txMock)),
}));
vi.mock('@/lib/encrypt', () => ({
  decryptField: vi.fn((stored: string) => stored.replace(/^enc:/, '')),
  normalizeDocument: (doc: string) => doc.replace(/\D/g, ''),
}));
vi.mock('@/modules/billing/server/faturable', () => ({ loadFaturableAccount: loadFaturableMock }));
vi.mock('./integrator-asaas-payment-client', () => clientMocks);

import {
  generateIntegratorAsaasChargeLink,
  regenerateIntegratorAsaasChargeLink,
} from './integrator-asaas-charge-service';

const ORG_ID = '22222222-2222-4222-8222-222222222222';
const ACC_ID = '33333333-3333-4333-8333-333333333333';
const CHG_ID = '44444444-4444-4444-8444-444444444444';

const session: Session = {
  sessionId: 's1', userId: 'u1', organizationId: ORG_ID, role: 'INTEGRADOR', scope: 'INTEGRADOR',
  email: 'int@khroma.test', expiresAt: new Date(Date.now() + 60_000),
};

describe('integrator-asaas-charge-service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-20T12:00:00Z'));
    txMock.integratorAsaasAccount.findUnique.mockResolvedValue({
      id: 'aa_1', environment: 'PRODUCTION', status: 'CONNECTED', apiKeyEncrypted: 'enc:api', deletedAt: null,
    });
    txMock.integratorAsaasCustomer.findUnique.mockResolvedValue({ asaasCustomerId: 'cus_1' });
    txMock.organization.findUnique.mockResolvedValue({ name: 'Alpha Segurança', managerId: null, paymentFlow: 'DIRETO', usesAsaas: true });
    txMock.consumerAccount.findFirst.mockResolvedValue({
      id: ACC_ID, name: 'Cliente A', dueDay: 10, contractTermMonths: 24, documentEncrypted: 'enc:12345678901',
      email: 'cli@test.com', phone: '11999999999', createdAt: new Date('2026-09-01T00:00:00Z'), items: [],
    });
    txMock.charge.findFirst.mockResolvedValue(null);
    loadFaturableMock.mockResolvedValue({
      id: ACC_ID, dueDay: 10, monthlyTotal: 120, prices: [120],
      items: [{ id: 'it1', productId: 'p1', description: 'Monitoramento' }],
    });
    txMock.charge.create.mockResolvedValue({
      id: CHG_ID, totalAmount: 120, isSandbox: false, items: [{ description: 'Monitoramento' }],
    });
    clientMocks.findPaymentsByReference.mockResolvedValue([]);
    clientMocks.createPayment.mockResolvedValue({ id: 'pay_1', invoiceUrl: 'https://asaas.com/i/pay_1' });
  });

  afterEach(() => vi.useRealTimers());

  it('gera link no 1º clique com valor exato e sem taxa na fatura do cliente', async () => {
    const res = await generateIntegratorAsaasChargeLink(session, { consumerAccountId: ACC_ID, period: '2026-12' });
    expect(res.reused).toBe(false);
    expect(res.invoiceUrl).toBe('https://asaas.com/i/pay_1');
    expect(clientMocks.createPayment).toHaveBeenCalledWith('PRODUCTION', 'api', expect.objectContaining({ value: 120, externalReference: CHG_ID }));
  });

  it('reutiliza cobrança aberta existente sem chamar createPayment novamente', async () => {
    txMock.charge.findFirst.mockResolvedValue({
      id: CHG_ID, asaasInvoiceUrl: 'https://asaas.com/i/existing', installmentLabel: 'Alpha — Parcela 4/24',
      installmentNumber: 4, totalInstallments: 24, period: '2026-12', totalAmount: 120, items: [{ description: 'Monitoramento' }],
    });
    const res = await generateIntegratorAsaasChargeLink(session, { consumerAccountId: ACC_ID, period: '2026-12' });
    expect(res.reused).toBe(true);
    expect(clientMocks.createPayment).not.toHaveBeenCalled();
  });

  it('recusa competência futura e valor abaixo de R$ 5,00', async () => {
    await expect(generateIntegratorAsaasChargeLink(session, { consumerAccountId: ACC_ID, period: '2027-01' })).rejects.toThrow(ValidationError);
    loadFaturableMock.mockResolvedValue({ id: ACC_ID, dueDay: 10, monthlyTotal: 4.5, prices: [4.5], items: [] });
    await expect(generateIntegratorAsaasChargeLink(session, { consumerAccountId: ACC_ID, period: '2026-12' })).rejects.toThrow(/5,00/);
  });

  it('regenera parcela EMITIDA cancelando cobrança anterior no Asaas', async () => {
    txMock.charge.findFirst
      .mockResolvedValueOnce({ id: CHG_ID, status: 'EMITIDA', consumerAccountId: ACC_ID, period: '2026-12', asaasChargeId: 'pay_old', isSandbox: false })
      .mockResolvedValueOnce(null);
    clientMocks.deletePayment.mockResolvedValue({ deleted: true });
    const res = await regenerateIntegratorAsaasChargeLink(session, { chargeId: CHG_ID });
    expect(res.invoiceUrl).toBe('https://asaas.com/i/pay_1');
    expect(clientMocks.deletePayment).toHaveBeenCalledWith('PRODUCTION', 'api', 'pay_old');
  });

  it('recusa regenerar parcela já PAGA', async () => {
    txMock.charge.findFirst.mockResolvedValue({ id: CHG_ID, status: 'PAGA', consumerAccountId: ACC_ID, period: '2026-12', asaasChargeId: 'pay_old', isSandbox: false });
    await expect(regenerateIntegratorAsaasChargeLink(session, { chargeId: CHG_ID })).rejects.toThrow(ConflictError);
  });
});
