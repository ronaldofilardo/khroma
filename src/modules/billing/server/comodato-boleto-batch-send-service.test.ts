import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';

const txMock = {
  comodatoInstallment: { findMany: vi.fn(), updateMany: vi.fn() },
  auditLog: { create: vi.fn() },
};

vi.mock('@/server/authorize', () => ({ assertAuthorized: vi.fn() }));
vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s, _p, fn) => fn(txMock)),
}));
vi.mock('@/server/audit', () => ({ recordAudit: vi.fn().mockResolvedValue(undefined) }));
vi.mock('./billing-comodato-notifications', () => ({
  notifyComodatoBoletoSent: vi.fn().mockResolvedValue(undefined),
}));

import { recordAudit } from '@/server/audit';
import { notifyComodatoBoletoSent } from './billing-comodato-notifications';
import { sendComodatoBoletoBatch } from './comodato-boleto-batch-send-service';

const SUPORTE_SESSION = { userId: 'u-1', organizationId: 'org-sup', role: 'SUPORTE', scope: 'SUPORTE' } as unknown as Session;
const GESTOR_SESSION = { userId: 'u-2', organizationId: 'org-ges', role: 'GESTOR', scope: 'GESTOR' } as unknown as Session;
const ID_1 = '11111111-1111-4111-8111-111111111111';
const ID_2 = '22222222-2222-4222-8222-222222222222';
const FUTURE_DATE = '2099-12-31';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('sendComodatoBoletoBatch', () => {
  it('envia lote atômico do mesmo integrador e cliente com 1 auditoria e 1 notificação', async () => {
    txMock.comodatoInstallment.findMany.mockResolvedValueOnce([
      { id: ID_1, organizationId: 'org-int', installmentNumber: 2, status: 'EMITIDA', boletoSentAt: null, integratorReportedPaidAt: null, comodatoCharge: { activationChargeId: null, consumerAccountId: 'cli-1' } },
      { id: ID_2, organizationId: 'org-int', installmentNumber: 2, status: 'EMITIDA', boletoSentAt: null, integratorReportedPaidAt: null, comodatoCharge: { activationChargeId: null, consumerAccountId: 'cli-1' } },
    ]);
    txMock.comodatoInstallment.updateMany.mockResolvedValueOnce({ count: 2 });

    const result = await sendComodatoBoletoBatch(SUPORTE_SESSION, {
      installmentIds: [ID_1, ID_2], dueDate: FUTURE_DATE, reference: 'LINHA-123',
    });

    expect(result.count).toBe(2);
    expect(txMock.comodatoInstallment.updateMany).toHaveBeenCalledTimes(1);
    expect(recordAudit).toHaveBeenCalledTimes(1);
    expect(notifyComodatoBoletoSent).toHaveBeenCalledWith(txMock, expect.objectContaining({ groupCount: 2, organizationId: 'org-int' }));
  });

  it('rejeita lote misturando clientes diferentes', async () => {
    txMock.comodatoInstallment.findMany.mockResolvedValueOnce([
      { id: ID_1, organizationId: 'org-int', installmentNumber: 2, status: 'EMITIDA', boletoSentAt: null, integratorReportedPaidAt: null, comodatoCharge: { activationChargeId: null, consumerAccountId: 'cli-1' } },
      { id: ID_2, organizationId: 'org-int', installmentNumber: 2, status: 'EMITIDA', boletoSentAt: null, integratorReportedPaidAt: null, comodatoCharge: { activationChargeId: null, consumerAccountId: 'cli-2' } },
    ]);

    await expect(sendComodatoBoletoBatch(SUPORTE_SESSION, { installmentIds: [ID_1, ID_2], dueDate: FUTURE_DATE })).rejects.toThrow('mesmo integrador e cliente');
    expect(txMock.comodatoInstallment.updateMany).not.toHaveBeenCalled();
  });

  it('rejeita lote contendo 1ª parcela unificada com ativação', async () => {
    txMock.comodatoInstallment.findMany.mockResolvedValueOnce([
      { id: ID_1, organizationId: 'org-int', installmentNumber: 1, status: 'EMITIDA', boletoSentAt: null, integratorReportedPaidAt: null, comodatoCharge: { activationChargeId: 'chg-1', consumerAccountId: 'cli-1' } },
    ]);

    await expect(sendComodatoBoletoBatch(SUPORTE_SESSION, { installmentIds: [ID_1], dueDate: FUTURE_DATE })).rejects.toThrow('boleto de ativação');
    expect(txMock.comodatoInstallment.updateMany).not.toHaveBeenCalled();
  });

  it('bloqueia usuário que não seja SUPORTE', async () => {
    await expect(sendComodatoBoletoBatch(GESTOR_SESSION, { installmentIds: [ID_1], dueDate: FUTURE_DATE })).rejects.toThrow('Apenas o SUPORTE');
  });
});
