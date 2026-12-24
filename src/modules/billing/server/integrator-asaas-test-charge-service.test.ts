import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { createIntegratorAsaasTestCharge } from './integrator-asaas-test-charge-service';

const targetMock = vi.hoisted(() => vi.fn());
const getMyAccMock = vi.hoisted(() => vi.fn());
const createCustMock = vi.hoisted(() => vi.fn());
const createPayMock = vi.hoisted(() => vi.fn());

const { mockTx } = vi.hoisted(() => ({
  mockTx: {
    integratorAsaasAccount: { findUnique: vi.fn(), update: vi.fn() },
    organization: { findUnique: vi.fn() },
  },
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s, _p, cb: (tx: unknown) => unknown) => cb(mockTx)),
}));
vi.mock('@/server/audit', () => ({ recordAudit: vi.fn() }));
vi.mock('@/lib/encrypt', () => ({
  decryptField: vi.fn().mockReturnValue('12345678000199'),
  normalizeDocument: (val: string) => val.replace(/\D/g, ''),
}));
vi.mock('./integrator-asaas-scope', () => ({
  resolveIntegratorAsaasTarget: targetMock,
  assertAsaasEnabledForTarget: vi.fn(),
}));
vi.mock('./integrator-asaas-account-client', () => ({ getMyAccount: getMyAccMock }));
vi.mock('./integrator-asaas-payment-client', () => ({ createCustomer: createCustMock, createPayment: createPayMock }));

const SESSION: Session = {
  sessionId: 's-1', userId: 'u-1', organizationId: 'i-1',
  role: 'INTEGRADOR', scope: 'INTEGRADOR', email: 'i@khroma.com', expiresAt: new Date(),
};

describe('createIntegratorAsaasTestCharge', () => {
  it('rejeita conta desconectada e documento indisponível', async () => {
    targetMock.mockResolvedValueOnce({ integratorId: 'i-1', integratorName: 'Int 1', usesAsaas: true });
    mockTx.integratorAsaasAccount.findUnique.mockResolvedValueOnce(null);
    mockTx.organization.findUnique.mockResolvedValueOnce({ name: 'Int 1', documentEncrypted: null });
    await expect(createIntegratorAsaasTestCharge(SESSION)).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    targetMock.mockResolvedValueOnce({ integratorId: 'i-1', integratorName: 'Int 1', usesAsaas: true });
    mockTx.integratorAsaasAccount.findUnique.mockResolvedValueOnce({ id: 'aa-1', status: 'CONNECTED', apiKeyEncrypted: 'enc', environment: 'SANDBOX' });
    mockTx.organization.findUnique.mockResolvedValueOnce({ name: 'Int 1', documentEncrypted: null });
    getMyAccMock.mockResolvedValueOnce({ cpfCnpj: '123', email: 'a@b.com' });
    await expect(createIntegratorAsaasTestCharge(SESSION)).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('cria cobrança Pix teste de R$ 5,00 e atualiza lastTestChargeId', async () => {
    targetMock.mockResolvedValueOnce({ integratorId: 'i-1', integratorName: 'Int 1', usesAsaas: true });
    mockTx.integratorAsaasAccount.findUnique.mockResolvedValueOnce({ id: 'aa-1', status: 'CONNECTED', apiKeyEncrypted: 'enc', environment: 'SANDBOX' });
    mockTx.organization.findUnique.mockResolvedValueOnce({ name: 'Int 1', documentEncrypted: 'enc' });
    getMyAccMock.mockResolvedValueOnce({ cpfCnpj: null, email: 'a@b.com' });
    createCustMock.mockResolvedValueOnce({ id: 'cus-1' });
    createPayMock.mockResolvedValueOnce({ id: 'pay-5', invoiceUrl: 'https://asaas/5' });

    const res = await createIntegratorAsaasTestCharge(SESSION);
    expect(res).toEqual({ chargeId: 'pay-5', invoiceUrl: 'https://asaas/5' });
    expect(mockTx.integratorAsaasAccount.update).toHaveBeenCalledTimes(1);
  });
});
