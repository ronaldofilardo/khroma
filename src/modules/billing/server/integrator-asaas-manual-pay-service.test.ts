import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { ConflictError } from '@/server/errors';

const txMock = {
  charge: { findFirst: vi.fn(), update: vi.fn(), updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
  integratorAsaasAccount: { findUnique: vi.fn() },
  operationalFeeEntry: { createMany: vi.fn() },
  auditLog: { create: vi.fn() },
};

const clientMocks = vi.hoisted(() => ({ deletePayment: vi.fn(), getPayment: vi.fn() }));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s: Session, _p: string, fn: (tx: typeof txMock) => unknown) => fn(txMock)),
  executeSystemTransaction: vi.fn((fn: (tx: typeof txMock) => unknown) => fn(txMock)),
}));
vi.mock('@/lib/encrypt', () => ({ decryptField: vi.fn((stored: string) => stored.replace(/^enc:/, '')) }));
vi.mock('./integrator-asaas-payment-client', () => clientMocks);

import { markIntegratorAsaasChargePaidManually } from './integrator-asaas-manual-pay-service';

const ORG_ID = '22222222-2222-4222-8222-222222222222';
const CHG_ID = '44444444-4444-4444-8444-444444444444';

const session: Session = {
  sessionId: 's1', userId: 'u1', organizationId: ORG_ID, role: 'INTEGRADOR', scope: 'INTEGRADOR',
  email: 'int@khroma.test', expiresAt: new Date(Date.now() + 60_000),
};

describe('integrator-asaas-manual-pay-service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    txMock.charge.findFirst.mockResolvedValue({
      id: CHG_ID, status: 'EMITIDA', asaasChargeId: 'pay_1', totalAmount: 100, settlementSource: null, isSandbox: false,
    });
    txMock.integratorAsaasAccount.findUnique.mockResolvedValue({
      id: 'aa_1', environment: 'PRODUCTION', status: 'CONNECTED', apiKeyEncrypted: 'enc:api',
    });
  });

  it('cancela no Asaas e registra baixa MANUAL com confirmedBy: null e taxa zero', async () => {
    clientMocks.deletePayment.mockResolvedValue({ deleted: true });
    const res = await markIntegratorAsaasChargePaidManually(session, {
      chargeId: CHG_ID, method: 'DINHEIRO', reason: 'Recebido em mãos',
    });
    expect(res.settledVia).toBe('MANUAL');
    expect(txMock.operationalFeeEntry.createMany).not.toHaveBeenCalled();
    expect(txMock.charge.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'PAGA', settlementSource: 'MANUAL', confirmedBy: null }),
      }),
    );
  });

  it('converte para ASAAS_SYNC (com taxa APURADA) se Asaas recusar delete por pagamento simultâneo', async () => {
    clientMocks.deletePayment.mockRejectedValue(new Error('already paid'));
    clientMocks.getPayment.mockResolvedValue({ id: 'pay_1', status: 'RECEIVED', value: 100 });
    const res = await markIntegratorAsaasChargePaidManually(session, {
      chargeId: CHG_ID, method: 'PIX_DIRETO', reason: 'Cliente avisou',
    });
    expect(res.settledVia).toBe('ASAAS_SYNC');
    expect(txMock.operationalFeeEntry.createMany).toHaveBeenCalledWith(expect.objectContaining({ skipDuplicates: true }));
  });

  it('recusa baixa manual em parcela já PAGA', async () => {
    txMock.charge.findFirst.mockResolvedValue({ id: CHG_ID, status: 'PAGA', asaasChargeId: 'pay_1' });
    await expect(
      markIntegratorAsaasChargePaidManually(session, { chargeId: CHG_ID, method: 'DINHEIRO', reason: 'duplicado' }),
    ).rejects.toThrow(ConflictError);
  });
});
