import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { ForbiddenError } from '@/server/errors';

const txMock = {
  organization: { findFirst: vi.fn(), findUnique: vi.fn() },
  integratorAsaasAccount: { findUnique: vi.fn() },
  consumerAccount: { findFirst: vi.fn() },
  charge: { findFirst: vi.fn(), update: vi.fn() },
};

const clientMocks = vi.hoisted(() => ({
  createCustomer: vi.fn(),
  createPayment: vi.fn(),
  findPaymentsByReference: vi.fn(),
  deletePayment: vi.fn(),
  getPayment: vi.fn(),
  getMyAccount: vi.fn(),
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s: Session, _p: string, fn: (tx: typeof txMock) => unknown) => fn(txMock)),
}));
vi.mock('@/lib/encrypt', () => ({
  encryptField: (plain: string) => `enc:${plain}`,
  decryptField: (stored: string) => stored.replace(/^enc:/, ''),
  normalizeDocument: (doc: string) => doc.replace(/\D/g, ''),
}));
vi.mock('./integrator-asaas-account-client', () => ({
  getMyAccount: clientMocks.getMyAccount,
  deleteWebhook: vi.fn(),
}));
vi.mock('./integrator-asaas-payment-client', () => ({
  createCustomer: clientMocks.createCustomer,
  createPayment: clientMocks.createPayment,
  findPaymentsByReference: clientMocks.findPaymentsByReference,
  deletePayment: clientMocks.deletePayment,
  getPayment: clientMocks.getPayment,
}));

import { connectIntegratorAsaasAccount, getIntegratorAsaasAccountSummary } from './integrator-asaas-account-service';
import { createIntegratorAsaasTestCharge } from './integrator-asaas-test-charge-service';
import { generateIntegratorAsaasChargeLink, regenerateIntegratorAsaasChargeLink } from './integrator-asaas-charge-service';

const ORG_ID = '22222222-2222-4222-8222-222222222222';
const ACC_ID = '33333333-3333-4333-8333-333333333333';
const CHG_ID = '44444444-4444-4444-8444-444444444444';

const session: Session = {
  sessionId: 's1', userId: 'u1', organizationId: ORG_ID, role: 'INTEGRADOR', scope: 'INTEGRADOR',
  email: 'int@khroma.test', expiresAt: new Date(Date.now() + 60_000),
};

describe('integrator-asaas-gate (usesAsaas)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-20T12:00:00Z'));
    txMock.integratorAsaasAccount.findUnique.mockResolvedValue(null);
    txMock.organization.findFirst.mockResolvedValue({
      id: ORG_ID, name: 'Integrador Beta', paymentFlow: 'VIA_INTEGRADOR', usesAsaas: false,
    });
    txMock.organization.findUnique.mockResolvedValue({
      name: 'Integrador Beta', managerId: null, paymentFlow: 'VIA_INTEGRADOR', usesAsaas: false,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('retorna usesAsaas: true no primeiro onboarding quando record é nulo e DIRETO', async () => {
    txMock.organization.findFirst.mockResolvedValue({
      id: ORG_ID, name: 'Integrador Alpha', paymentFlow: 'DIRETO', usesAsaas: true,
    });
    const summary = await getIntegratorAsaasAccountSummary(session);
    expect(summary.status).toBe('DISCONNECTED');
    expect(summary.usesAsaas).toBe(true);
  });

  it('retorna usesAsaas: false quando record é nulo e VIA_INTEGRADOR', async () => {
    const summary = await getIntegratorAsaasAccountSummary(session);
    expect(summary.status).toBe('DISCONNECTED');
    expect(summary.usesAsaas).toBe(false);
  });

  it('bloqueia conexão e Pix teste quando usesAsaas é false', async () => {
    await expect(connectIntegratorAsaasAccount(session, { apiKey: '$aact_valid_key_1234' })).rejects.toThrow(ForbiddenError);
    await expect(createIntegratorAsaasTestCharge(session)).rejects.toThrow(ForbiddenError);
    expect(clientMocks.getMyAccount).not.toHaveBeenCalled();
    expect(clientMocks.createPayment).not.toHaveBeenCalled();
  });

  it('bloqueia geração de novo link quando usesAsaas é false mesmo com chave conectada', async () => {
    txMock.integratorAsaasAccount.findUnique.mockResolvedValue({
      id: 'aa_1', environment: 'PRODUCTION', status: 'CONNECTED', apiKeyEncrypted: 'enc:api', deletedAt: null,
    });
    txMock.consumerAccount.findFirst.mockResolvedValue({ id: ACC_ID, name: 'Cliente A', items: [] });
    await expect(
      generateIntegratorAsaasChargeLink(session, { consumerAccountId: ACC_ID, period: '2026-12' }),
    ).rejects.toThrow(ForbiddenError);
    expect(clientMocks.createPayment).not.toHaveBeenCalled();
  });

  it('bloqueia regeneração antes de deletePayment e charge.update quando usesAsaas é false', async () => {
    txMock.integratorAsaasAccount.findUnique.mockResolvedValue({
      id: 'aa_1', environment: 'PRODUCTION', status: 'CONNECTED', apiKeyEncrypted: 'enc:api', deletedAt: null,
    });
    txMock.charge.findFirst.mockResolvedValue({
      id: CHG_ID, status: 'EMITIDA', consumerAccountId: ACC_ID, period: '2026-12', asaasChargeId: 'pay_1', isSandbox: false,
    });
    await expect(regenerateIntegratorAsaasChargeLink(session, { chargeId: CHG_ID })).rejects.toThrow(ForbiddenError);
    expect(clientMocks.deletePayment).not.toHaveBeenCalled();
    expect(txMock.charge.update).not.toHaveBeenCalled();
  });
});
