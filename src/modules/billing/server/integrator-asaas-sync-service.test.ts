import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import {
  syncIntegratorAsaasBatchForOrg,
  syncIntegratorAsaasCharges,
  syncSingleIntegratorAsaasCharge,
} from './integrator-asaas-sync-service';

const getPayMock = vi.hoisted(() => vi.fn());
const applyMock = vi.hoisted(() => vi.fn());
const fetchRemoteMock = vi.hoisted(() => vi.fn());

const { mockTx } = vi.hoisted(() => ({
  mockTx: {
    charge: { findFirst: vi.fn(), findMany: vi.fn() },
    integratorAsaasAccount: { findUnique: vi.fn(), update: vi.fn() },
  },
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s, _p, cb: (tx: unknown) => unknown) => cb(mockTx)),
  executeSystemTransaction: vi.fn((cb: (tx: unknown) => unknown) => cb(mockTx)),
}));
vi.mock('@/lib/encrypt', () => ({ decryptField: vi.fn().mockReturnValue('key') }));
vi.mock('./integrator-asaas-payment-client', () => ({ getPayment: getPayMock }));
vi.mock('./integrator-asaas-sync-apply', () => ({ applySyncedPaymentStatus: applyMock }));
vi.mock('./integrator-asaas-sync-fetch', () => ({ fetchRemotePayments: fetchRemoteMock }));

const INTEGRADOR: Session = {
  sessionId: 's-1', userId: 'u-1', organizationId: 'o-1',
  role: 'INTEGRADOR', scope: 'INTEGRADOR', email: 'i@khroma.com', expiresAt: new Date(),
};

describe('integrator-asaas-sync-service', () => {
  it('syncSingle valida cobrança ausente, conta desconectada e sucesso', async () => {
    mockTx.charge.findFirst.mockResolvedValueOnce(null);
    mockTx.integratorAsaasAccount.findUnique.mockResolvedValueOnce(null);
    await expect(syncSingleIntegratorAsaasCharge(INTEGRADOR, 'c-1')).rejects.toMatchObject({ code: 'NOT_FOUND' });

    mockTx.charge.findFirst.mockResolvedValueOnce({ id: 'c-1', asaasChargeId: 'p-1' });
    mockTx.integratorAsaasAccount.findUnique.mockResolvedValueOnce({ status: 'DISCONNECTED', apiKeyEncrypted: null });
    await expect(syncSingleIntegratorAsaasCharge(INTEGRADOR, 'c-1')).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    mockTx.charge.findFirst.mockResolvedValueOnce({ id: 'c-1', asaasChargeId: 'p-1' });
    mockTx.integratorAsaasAccount.findUnique.mockResolvedValueOnce({ status: 'CONNECTED', apiKeyEncrypted: 'enc', environment: 'SANDBOX' });
    getPayMock.mockResolvedValueOnce({ id: 'p-1' });
    applyMock.mockResolvedValueOnce('UPDATED');
    expect(await syncSingleIntegratorAsaasCharge(INTEGRADOR, 'c-1')).toEqual({ outcome: 'UPDATED' });
  });

  it('syncBatch retorna zeros quando desconectado ou sem cobranças', async () => {
    mockTx.integratorAsaasAccount.findUnique.mockResolvedValueOnce(null);
    mockTx.charge.findMany.mockResolvedValueOnce([]);
    expect((await syncIntegratorAsaasBatchForOrg('o-1')).checked).toBe(0);
  });

  it('syncBatch processa correspondência por externalReference e remoteId e atualiza lastSyncAt', async () => {
    mockTx.integratorAsaasAccount.findUnique.mockResolvedValueOnce({ id: 'aa-1', status: 'CONNECTED', apiKeyEncrypted: 'enc', environment: 'SANDBOX' });
    mockTx.charge.findMany.mockResolvedValueOnce([{ id: 'c-1', asaasChargeId: 'p-1' }]);
    fetchRemoteMock.mockResolvedValueOnce({
      partial: false,
      rows: [
        { id: 'p-1', externalReference: 'c-1' },
        { id: 'p-unmatched', externalReference: null },
      ],
    });
    applyMock.mockResolvedValueOnce('UPDATED');

    const res = await syncIntegratorAsaasCharges(INTEGRADOR);
    expect(res).toMatchObject({ checked: 1, updated: 1, partial: false });
    expect(mockTx.integratorAsaasAccount.update).toHaveBeenCalledTimes(1);
  });
});
