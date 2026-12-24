import { describe, expect, it, vi } from 'vitest';
import { cancelChargeForRegeneration, cancelRemoteAsaasCharge } from './integrator-asaas-cancel-guard';
import type { Session } from '@/server/session';

const deleteMock = vi.hoisted(() => vi.fn());
const getMock = vi.hoisted(() => vi.fn());
const syncMock = vi.hoisted(() => vi.fn());
const auditMock = vi.hoisted(() => vi.fn());
const { mockTx } = vi.hoisted(() => ({ mockTx: { charge: { update: vi.fn() } } }));

vi.mock('@/lib/encrypt', () => ({ decryptField: vi.fn().mockReturnValue('api-key') }));
vi.mock('./integrator-asaas-payment-client', () => ({ deletePayment: deleteMock, getPayment: getMock }));
vi.mock('./integrator-asaas-sync-apply', () => ({
  applySyncedPaymentStatus: syncMock,
  isAsaasPaidStatus: (status: string) => status === 'RECEIVED' || status === 'CONFIRMED',
}));
vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s, _p, cb: (tx: unknown) => unknown) => cb(mockTx)),
}));
vi.mock('@/server/audit', () => ({ recordAudit: auditMock }));

const BASE_REQ = { environment: 'SANDBOX' as const, apiKeyEncrypted: 'enc', asaasChargeId: 'pay-1' };
const SESSION: Session = {
  sessionId: 's-1', userId: 'u-1', organizationId: 'o-1',
  role: 'INTEGRADOR', scope: 'INTEGRADOR', email: 'i@khroma.com', expiresAt: new Date(),
};

describe('integrator-asaas-cancel-guard', () => {
  it('retorna CANCELLED quando deletePayment funciona', async () => {
    deleteMock.mockResolvedValueOnce({});
    expect(await cancelRemoteAsaasCharge(BASE_REQ)).toEqual({ kind: 'CANCELLED' });
  });

  it.each([
    [{ status: 'RECEIVED', deleted: false }, 'ALREADY_PAID'],
    [{ status: 'PENDING', deleted: true }, 'CANCELLED'],
    [{ status: 'PENDING', deleted: false }, 'STILL_OPEN'],
  ])('classifica fallback getPayment %o como %s', async (remote, expectedKind) => {
    deleteMock.mockRejectedValueOnce(new Error('fail'));
    getMock.mockResolvedValueOnce(remote);
    const result = await cancelRemoteAsaasCharge(BASE_REQ);
    expect(result.kind).toBe(expectedKind);
  });

  it('retorna UNREACHABLE quando delete e get falham', async () => {
    deleteMock.mockRejectedValueOnce(new Error('fail'));
    getMock.mockRejectedValueOnce(new Error('timeout'));
    expect(await cancelRemoteAsaasCharge(BASE_REQ)).toEqual({ kind: 'UNREACHABLE' });
  });

  it('cancelChargeForRegeneration cancela localmente e audita quando remoto cancela', async () => {
    deleteMock.mockResolvedValueOnce({});
    await cancelChargeForRegeneration(SESSION, { id: 'c-1', status: 'EMITIDA', asaasChargeId: 'pay-1' }, { environment: 'SANDBOX', apiKeyEncrypted: 'enc' });
    expect(mockTx.charge.update).toHaveBeenCalledTimes(1);
    expect(auditMock).toHaveBeenCalledTimes(1);
  });

  it('cancelChargeForRegeneration lança ConflictError quando STILL_OPEN ou ALREADY_PAID', async () => {
    deleteMock.mockRejectedValueOnce(new Error('fail'));
    getMock.mockResolvedValueOnce({ status: 'PENDING', deleted: false });
    await expect(
      cancelChargeForRegeneration(SESSION, { id: 'c-1', status: 'EMITIDA', asaasChargeId: 'pay-1' }, { environment: 'SANDBOX', apiKeyEncrypted: 'enc' }),
    ).rejects.toMatchObject({ code: 'CONFLICT' });
  });
});
